// The «Game loop» that Firebase Test Lab starts on true phones (docs/TELEFONI-VERI.md), on the side of the page: two thumbs that fight by themselves, and the count of the pictures. The side of the app is tried in android/ (testDebug) and by ci/loop.sh. Run: node --test tests/loop.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CAREER, LOOP, Stand } from './stand.mjs';

const GLASS = [[390, 844], [844, 390], [320, 568], [568, 320], [360, 800], [412, 915], [915, 412], [800, 1280], [1280, 800]], src = (f) => fs.readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8');
/** What Loop.kt does with a fight, for so many seconds of it. pieces: what has gone on the glass. */
function play(S, L, hall, seconds) { const pieces = []; L.fight(hall); for (let i = 0; i < 5000; i++) { const o = L.look(); if (o.s >= seconds) return { o, pieces }; if (o.hands) { pieces.push(o.hands); S.glass(o.hands); } else S.run(250); } throw new Error('it never ended'); }
const taps = (h) => h.to.filter((t) => t[2] === 'd').length;

test('two thumbs that do not look keep a fight of two minutes going, on every screen, and the game hears straights, hooks, guard and dodge, nothing else', () => {
  let ended = 0, falls = 0;
  for (const [W, H] of GLASS) for (const seed of [1, 2]) {
    const S = new Stand({ W, H, seed }), L = S.load(); S.gong.enter(); const { o, pieces } = play(S, L, 'porto', 120), at = `${W}×${H}, ${seed}`, h = S.heard; ended += L.tell().done.length; falls += S.up.length; assert.ok(o.s < 124, at);
    assert.deepEqual(Object.keys(h).filter((k) => !['straightL', 'straightR', 'hookL', 'hookR', 'guard', 'dash'].includes(k)), [], `${at}: ${JSON.stringify(h)}`); for (const [k, n] of [['straightL', 35], ['straightR', 25], ['hookL', 10], ['hookR', 15], ['guard', 30], ['dash', 15]]) assert.ok(h[k] >= n, `${at}: ${k} ${h[k]}`); // the guard is heard when it goes up and when it goes down
    const each = pieces.reduce((n, p) => n + taps(p), 0) / (pieces.reduce((n, p) => n + p.ms, 0) / 1000); assert.ok(each > 1.2 && each < 3.5, `${at}: ${each} touches a second`); assert.equal(S.gong.drink, 'water', 'the corner between two rounds is left at once');
  }
  assert.ok(ended <= 2, `${ended} fights of ${GLASS.length * 2} were over before their time`); assert.ok(falls > 0, 'he has been on the floor, and got up');
});

test('every finger that goes down comes up, stays on the glass, and hooks are level', () => {
  for (const [W, H] of GLASS) {
    const S = new Stand({ W, H }), L = S.load(), A = S.gong.hud.at, near = (x, y, p) => Math.hypot(x * W - p.x, y * H - p.y) < p.r; L.fight('usa'); S.run(9000); S.gong.mode = 'fight'; let hooks = 0, held = 0, dodges = 0;
    for (let i = 0; i < 5; i++) {
      const h = L.look().hands, down = new Map(); let t = 0; assert.ok(h.ms >= 2400 && h.ms <= 3000);
      for (const [when, id, k, x, y] of h.to) {
        assert.ok(when >= t && when < h.ms && x > 0 && x < 1 && y > 0 && y < 1, `${W}×${H} ${when} ${x} ${y}`); t = when; if (k === 'd') { assert.ok(!down.has(id)); down.set(id, [when, x, y]); continue; } const from = down.get(id); assert.ok(from, 'a finger that is not there'); if (k !== 'u') continue;
        down.delete(id); const dx = (x - from[1]) * W, dy = (y - from[2]) * H, ms = when - from[0]; if (Math.abs(dx) > 20) { hooks++; assert.ok(Math.abs(dy) < 0.1 && (id ? dx < 0 : dx > 0) && ms <= 120, 'level, quick, towards the middle'); } else if (ms > 200) { held++; assert.ok(!id && near(from[1], from[2], A.guard), 'the guard is its button, bottom left'); } else if (near(from[1], from[2], A.dodge)) { dodges++; assert.ok(id, 'the dodge is its button, bottom right'); }
      }
      assert.equal(down.size, 0, 'at the end of a piece both hands are free');
    }
    assert.ok(hooks >= 5 && held >= 3 && dodges >= 3, `${hooks} ${held} ${dodges}`);
  }
});

test('who is on the floor gets up; and if a fight ends all the same another one begins, until the time is over', () => {
  const S = new Stand({ harder: 4, seed: 3 }), L = S.load(); S.gong.enter(); const { pieces } = play(S, L, 'porto', 240), T = L.tell(); assert.ok(pieces.some((p) => p.ms === 800 && taps(p) === 4), 'one side and then the other'); assert.ok(S.up.length > 0, 'he got up');
  assert.ok(T.done.length >= 1); for (const d of T.done) assert.ok(d.how && typeof d.won === 'boolean' && d.round >= 1 && d.load > 700 && d.load < 900, JSON.stringify(d)); assert.equal(S.card.arena, 'porto');
  S.gong.stage.pulse = null; assert.match(L.tell().report, /rapporto dopo [1-9]\d+ immagini/, 'the fight that is on has just begun: the report is of the one before'); assert.equal(L.tell().pulse.aim, 60);
});

test('what the game asks is answered: he is under fourteen, a pause goes on, the menu waits for a fight', () => {
  const S = new Stand(), L = S.load(); let said = 0; S.gong.enter(); assert.deepEqual(L.look(), { mode: 'menu', hidden: false, ask: '', s: 0, load: null });
  const button = { click() { said++; S.asks = null; } }; S.asks = { innerText: ' QUANTI ANNI\nHAI? ', querySelector: (q) => (q === '[data-v="say:child"]' ? button : null) }; assert.equal(L.look().ask, 'QUANTI ANNI HAI?'); assert.equal(said, 1); assert.equal(L.look().ask, '');
  S.asks = { innerText: 'altro', querySelector: () => null }; assert.equal(L.look().ask, 'altro'); S.asks = null; assert.equal(S.gong.bout, null, 'nobody has asked for a fight yet');
  L.fight('porto'); S.run(8000); S.gong.paused = true; S.run(500); assert.equal(L.look().mode, 'paused'); assert.equal(S.gong.paused, false); S.gong.mode = 'menu'; L.look(); assert.equal(S.gong.mode, 'loading', 'thrown out of the fight, it begins again');
  S.doc.hidden = true; assert.equal(L.look().hidden, true);
});

test('the pictures are counted by what is on the screen, and the time between two things is of neither', () => {
  const S = new Stand({ hz: 50 }), L = S.load(), slow = (ms) => { S.now += ms; S.due += ms; }; S.gong.enter(); S.run(100); L.count('menu'); assert.equal(L.count('menu'), null, 'asked for twice'); S.run(10000); assert.deepEqual(L.count('menu'), { n: 499, s: 10, fps: 50, low: 50, worst: 20 }, 'the one that was being drawn while it was asked is of nobody');
  for (let i = 0; i < 101; i++) { if (i % 25 === 5) slow(80); S.run(20); } const c = L.count('menu'); assert.deepEqual([c.n, c.s, c.low, c.worst], [100, 2.3, 10, 100], 'four slow ones in a hundred'); assert.ok(Math.abs(c.fps - 43.1) < 0.1);
  slow(5000); L.fight('porto'); slow(3000); S.run(7000); assert.equal(L.look().mode, 'fight'); assert.equal(L.look().load, 3800, 'from the touch to the first picture of the ring'); const f = L.count('fight'); assert.equal(f.worst, 20); assert.equal(L.count('menu'), null); assert.equal(L.tell().count.n, f.n, 'the whole of the fights is not emptied');
  assert.deepEqual(L.detail(), { scale: 85, tier: 3 }); assert.deepEqual(L.tell().env, { gpu: 'finta', aim: 60 });
});

test('a pause, a page on top, the graphics taken away, the sums of the test itself: none of them is a slow picture', () => {
  const S = new Stand({ hz: 50 }), L = S.load(), slow = (ms) => { S.now += ms; S.due += ms; }, worst = (m, n, why) => { const c = L.count(m); assert.equal(c.worst, 20, why); assert.ok(Math.abs(c.n - n) <= 2, `${why}: ${c.n}`); };
  S.gong.enter(); S.run(100); L.count('menu'); S.run(1000); S.hide(true); S.run(4000); S.hide(false); S.run(1000); worst('menu', 100, 'behind another page');
  S.gong.stage.lost = true; S.run(700); S.gong.stage.lost = false; S.run(1000); S.gong.stage.lost = true; S.run(700); S.gong.stage.lost = false; S.run(1000); worst('menu', 100, 'without graphics'); assert.equal(L.tell().cuts, 2, 'and it is said how many times');
  L.fight('porto'); S.run(8000); assert.equal(L.look().mode, 'fight'); L.count('fight'); S.run(1000); S.gong.paused = true; S.run(3000); assert.equal(L.look().mode, 'paused'); S.run(1000); worst('fight', 100, 'a pause');
  S.run(1000); L.tell(); slow(90); S.run(1000); worst('fight', 100, 'on a slow phone, putting in order the pictures of ten minutes takes a while');
});

test('a game that gives up says why, and nobody waits for it', () => {
  const S = new Stand(), L = S.load(); S.gong.enter(); L.fight('porto'); S.run(8000); assert.equal(L.look().dead, undefined); S.gong.mode = 'dead'; S.words = ' Qualcosa è andato storto. '; S.run(1000); const o = L.look(); assert.deepEqual([o.mode, o.dead, o.hands], ['dead', 'Qualcosa è andato storto.', undefined]);
  const main = src('main.js'), stage = src('stage.js'); assert.match(main, /^  dead\(text\) \{ \$\('veil'\)\.classList\.remove\('off'\); \$\('veil'\)\.innerHTML = .*\$\{text\}.*this\.mode = 'dead';/m, 'the words are there'); assert.match(stage, /'webglcontextlost', .*this\.lost = true/); assert.match(stage, /^    if \(this\.lost\) return;/m);
});

test('nothing of it stays: at the end no career is written any more, and the page forgets', () => { const S = new Stand(), L = S.load(), n = S.saved.length; assert.equal(L.end(), true); S.gong.career.s.name = 'Altro'; S.gong.career.save(); S.gong.hold(); assert.equal(S.saved.length, n); assert.equal(S.kept, 0); assert.equal(S.shelf.size, 0); });

test('put in twice it is one', () => { const S = new Stand(), L = S.load(), draw = S.gong.stage.render; assert.equal(S.load(), L); assert.equal(S.gong.stage.render, draw); });

test('its career is one that the game takes as it is, with the picture that the game chooses by itself', () => {
  const s = new Stand().gong.career.s; for (const k of ['name', 'id', 'born', 'lesson', 'fights', 'stats', 'beaten']) assert.deepEqual(s[k], CAREER[k], k); assert.equal(s.set.quality, 0, 'Auto'); assert.ok(!('age' in CAREER) && !('age' in CAREER.set), 'the age is asked, as on a new phone'); assert.ok(s.fights > 0, 'it is asked after the first fight');
});

test('the game still has all that the script leans on', () => {
  const main = src('main.js'), app = main + src('app-ring.js') + src('app-career.js'), stage = src('stage.js'); assert.match(main, /window\.gong = new App\(\)/);
  for (const k of new Set([...LOOP.matchAll(/\bg\.(\w+)/g)].map((m) => m[1]))) assert.ok(new RegExp(`^  (get |async )?${k}\\(|this\\.${k}\\b`, 'm').test(app), `gong.${k}`);
  for (const m of ['intro', 'fight', 'corner', 'result', 'menu', 'loading']) assert.ok(app.includes(`this.mode = '${m}'`), m); for (const k of ['get pulse()', 'get tier()', 'this.pacer = ', '  render(']) assert.ok(stage.includes(k), k); assert.match(src('pacer.js'), /this\.scale|get scale\(/);
  assert.ok(src('privacy.js').includes('`say:${k}`') && /AGES = \['child'/.test(src('privacy.js')), 'the button of who is under fourteen'); assert.match(src('arena.js'), /^  porto: \{/m); assert.match(src('halls.js'), /^  usa: \{/m);
});
