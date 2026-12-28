// A hot phone, and one that spares its battery: what the app says (docs/PONTE.md, `heat`) and what the picture does about it. The loop is the one of main.js, the stage only counts how many times it is made anew, the phone is
// made of numbers and the app is the pretended one of host.mjs. Run: node --test tests/heat.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import './three.mjs';
import { page } from './host.mjs';
import { Pacer as Before } from './pacer-before.mjs';
// A page that answers anything to whoever asks: enough for main.js to be loaded here, as in joined.test.mjs. It never gets as far as starting.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud; document.hidden = false;
const { Bridge } = await import('../web/src/bridge.js'), { Heat } = await import('../web/src/heat.js'), { Pacer } = await import('../web/src/pacer.js'), { Extras } = await import('../web/src/quality.js'), { Stage } = await import('../web/src/stage.js'), { T } = await import('../web/src/text.js'), { Ui } = await import('../web/src/ui.js');
let clock = 0; performance.now = () => clock;

const RATIO = [1, 1.3, 1.7, 2.2], CAPS = page().__oathHost.caps, MUTE = CAPS.filter((c) => c !== 'heat');
/** A phone, as in pace.test.mjs: fixed work, work for each point drawn, and what the richer tiers add. */
const phone = (fixed, px, extra = 0.5) => (tier, scale) => fixed + px * (RATIO[tier] * scale) ** 2 + extra * tier, FAST = phone(3, 1.4), QUICK = phone(1, 0.7, 0.2), MID = phone(4, 2.9), SLOW = phone(5, 6), WEAK = phone(8, 13);
/** The game. host: what the pretended app is given, or null for a browser. dev, hz: the phone and the beats of its screen, both free to change while it runs. */
function game({ host = {}, dev = FAST, hz = 60, kind = Pacer, pacer = {}, ratio = RATIO } = {}) {
  const win = host ? page(host) : {}, bridge = new Bridge(win), P = Object.assign(new kind(ratio, pacer), { floor: 1 }), out = { value: 0 }, G = { P, out, win, dev, hz, t: 1000, shown: [], built: [], empty: 0, missed: 0, apart: 0, made: P.tier, line: { textContent: '', hidden: true } };
  const stage = Object.assign(Object.create(Stage.prototype), { pacer: P, extras: new Extras(out), sw: 1, sh: 1, OW: 1, OH: 1, resize(force) { assert.equal(force, true); G.made = P.tier; G.built.push({ t: G.t, at: G.at, tier: P.tier, n: G.shown.length }); } });
  const world = { arena: { shadowSize() { G.shadow = P.tier; } }, update() {}, render() { if (!A.paused) { stage.extras.step(P); if (P.tier !== G.made) G.apart++; } G.shown.push({ t: G.t, at: G.at, tier: P.tier, scale: P.scale, div: P.div, extra: out.value }); } };
  const A = Object.assign(Object.create(App.prototype), { stage, world, lobby: world, gym: {}, atlas: {}, bout: null, mode: 'menu', paused: false, sheet: false, veiled: false, sceneKind: '', then: 0, last: 1000, bad: 0, ads: { hushed: false }, sound: { update() {} }, career: { s: { set: { quality: 0, rate: 0 } } }, faults: { last: [] },
    ui: { ctl: false, root: { querySelector: (q) => (q === '[data-o="heat"]' ? G.line : null) } }, input: { poll() {}, on: true, meter: { n: 0, ms: 0 }, thumbs: { fingers: { size: 0 } }, eye: { size: 0 } }, walkAlone() {}, fightFrame() {}, timePage() {}, dead(t) { throw new Error(t); } });
  Object.defineProperty(G, 'at', { get: () => (A.paused ? 'pause' : A.mode === 'fight' ? A.bout.match.phase : A.mode) }); G.A = A;
  if (host?.early) win.__app.emit('app.heat', host.early); G.heat = A.heat = new Heat(A, bridge); A.scene('menu');
  /** Seconds of play. o: what changes in the game before them; phase: the one of the round. */
  G.run = (sec, { phase, ...o } = {}) => {
    Object.assign(A, o); if (phase) A.bout.match.phase = phase;
    for (const end = G.t + sec * 1000; G.t < end - 1e-6;) {
      const n = G.shown.length, s = 1000 / G.hz, b = G.built.length; clock = G.t; A.frame(G.t); const x = G.shown.at(-1), drawn = G.shown.length > n; if (!drawn && P.probe) { G.empty++; if (INSIDE.includes(G.at)) G.missed++; }
      const made = G.built.length > b && G.built.at(-1); if (made && made.n === G.shown.length) assert.fail(`made anew at ${made.at} and nothing drawn after it: the glass stays empty`); if (made && P.drop && INSIDE.includes(made.at)) assert.fail(`made anew at ${made.at} while the phone is hot`);
      G.t += drawn && !A.paused ? Math.max(1, Math.ceil(G.dev(x.tier, x.scale, G.t) / s - 1e-6)) * s : s;
    }
    assert.equal(A.bad, 0); return G;
  };
  G.say = (k, low = false) => win.__app.emit('app.heat', { k, low }); G.gone = (sec) => { G.t += sec * 1000; }; // in the background nothing is drawn and nothing is said
  /** Up to the gong: the loading, the walk to the ring. */
  G.gong = () => { A.mode = 'loading'; G.run(1); A.scene('fight'); A.bout = { match: { phase: 'ready' }, arena: {} }; G.run(1); G.run(6, { mode: 'intro' }); return G.run(0.1, { mode: 'fight', phase: 'fight' }); };
  G.round = (sec = 30) => G.run(sec, { mode: 'fight', phase: 'fight' }); G.corner = (sec = 10) => G.run(sec, { mode: 'corner', phase: 'break' }); G.menu = (sec = 10) => { A.bout = null; return G.run(sec, { mode: 'menu' }); };
  G.since = (t) => G.shown.filter((x) => x.t >= t); G.gaps = (t) => G.since(t).slice(1).map((x, i) => x.t - G.since(t)[i].t); return G;
}
/** Two fights, a phone that slows down, a screen that does, and what he may choose on the way. say: what the app says meanwhile. */
const story = (G, say = () => {}) => {
  const wide = G.dev; say(1); G.menu(20); G.gong(); say(0); G.round(40); G.corner(15); G.dev = (...a) => wide(...a) * 1.6; say(1); G.round(40); G.run(5, { phase: 'count' }); G.round(10); G.corner(15); G.dev = wide; G.hz /= 2; G.round(40); say(0); G.hz *= 2; G.corner(20); G.run(9, { mode: 'ko', phase: 'lost' }); G.menu(20); say(1);
  G.A.career.s.set.quality = 2; G.A.quality(); G.gong(); G.round(20); G.P.prefer(2); G.corner(10); say(0); G.A.career.s.set.quality = 0; G.A.quality(); G.round(40); G.run(3, { paused: true }); say(1); G.run(1, { paused: false }); G.P.prefer(0); G.corner(30); G.menu(10); return G;
}, jumpy = () => { let i = 0; return (tier, scale) => FAST(tier, scale) + (++i % 7 < 2 ? 9 : 0) + (i % 211 ? 0 : 60); }, PHONES = { FAST: () => FAST, QUICK: () => QUICK, MID: () => MID, SLOW: () => SLOW, WEAK: () => WEAK, jumpy };
const pic = (G) => { const { tier, scale, div } = G.shown.at(-1); return [tier, Math.round(scale * 100) / 100, div]; }, near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a}, not ${b}`), INSIDE = ['fight', 'count', 'lost', 'ko', 'drill', 'lesson', 'loading', 'advert'];
/** A fight at its best: the richest tier, whole, with everything on. */
const best = (o) => { const G = game(o); G.menu(30); G.gong(); G.corner(25); G.round(5); assert.deepEqual(pic(G).slice(0, 2), [3, 1]); assert.equal(G.out.value, 1); return G; };
/** ...and a whole minute of action has gone by with it. */
const proved = (o) => { const G = best(o); G.round(65); return G; };
/** How much of the rounds (or of another place) from t on is drawn under sixty pictures a second, from 0 to 1. */
const slow = (G, t = 0, at = 'fight') => { let a = 0, b = 0; for (const x of G.shown) if (x.at === at && x.t >= t) { b += x.div; if ((x.div * 1000) / G.hz > 20) a += x.div; } return a / b; };
/** A phone in which n pictures out of m take a little longer. */
const stumble = (dev, n, m, more) => { let i = 0; return (t, s) => dev(t, s) + (i++ % m < n ? more : 0); };

test('cool or warm: every picture is the one of a browser', () => {
  for (const [n, dev] of Object.entries(PHONES)) { const W = story(game({ host: null, dev: dev() })), A = game({ dev: dev() }); story(A, (k) => A.say(k)); assert.deepEqual(A.shown, W.shown, n); assert.deepEqual(A.built, W.built, n); assert.ok(A.shown.length > 9000, `${A.shown.length}`); assert.equal(A.line.hidden, true); assert.equal(A.heat.line, '<p class="small pulse" data-o="heat" style="color:var(--gold)" hidden></p>'); assert.equal(W.heat.line, '', 'and in a browser there is not even the line'); }
});

test('hot in the menus: one level lighter with the next picture, no extras, never more than sixty', () => {
  const G = game({ hz: 120, dev: QUICK, host: { platform: 'android' } }); G.menu(40); assert.deepEqual(pic(G), [3, 1, 1]); near(G.gaps(G.t - 500).at(-1), 1000 / 120); assert.equal(G.out.value, 1); const n = G.built.length, t = G.t;
  G.say(2); G.menu(1); assert.deepEqual(pic(G), [2, 1, 2]); assert.equal(G.since(t)[0].tier, 2, 'the first one already'); assert.equal(G.shadow, 2, 'and its shadows'); assert.equal(G.built.length, n + 1, 'made anew once'); assert.equal(G.out.value, 0); assert.ok(G.gaps(t).slice(1).every((x) => x > 16.6)); assert.equal(G.line.textContent, T.heat.hot); assert.equal(G.line.hidden, false);
  G.menu(120); assert.deepEqual(pic(G), [2, 1, 2], 'and there it stays as long as it is hot'); assert.equal(G.built.length, n + 1);
  const N = game({ hz: 90, dev: QUICK }); N.menu(40); near(N.gaps(N.t - 500).at(-1), 1000 / 90); N.say(2); N.menu(5); near(N.gaps(N.t - 500).at(-1), 1000 / 45, 0.01); // never more than sixty: a screen of ninety shows one picture every two
});

test('hot in the middle of a round: what costs nothing at once, the level only in the corner', () => {
  const G = best(), n = G.built.length, t = G.t; G.say(2); G.round(20); assert.deepEqual(pic(G), [3, 0.77, 1], 'as many points as the level below draws'); near(G.since(t)[0].scale, 1.7 / 2.2, 1e-9); assert.equal(G.since(t).find((x) => x.t > t + 200).extra, 0);
  for (const [mode, phase] of [['fight', 'count'], ['fight', 'lost'], ['ko', 'lost'], ['fight', 'count'], ['fight', 'fight']]) { G.run(4, { mode, phase }); assert.equal(G.built.length, n, `nothing is made anew: ${mode}, ${phase}`); } assert.deepEqual(pic(G), [3, 0.77, 1]);
  const bell = G.t; G.corner(); assert.equal(G.since(bell)[0].tier, 2, 'with the first picture of the corner'); assert.deepEqual(pic(G), [2, 1, 1]); assert.equal(G.built.length, n + 1); G.round(60); assert.deepEqual(pic(G), [2, 1, 1]); assert.equal(G.built.length, n + 1);
  const H = best(), m = H.built.length; H.say(2); H.round(5); H.run(1, { paused: true }); assert.equal(H.built.length, m + 1, 'or in the pause'); assert.deepEqual(H.shown.at(-1), { ...H.shown.at(-1), at: 'pause', tier: 2 }, 'where the picture behind the page is drawn again'); assert.equal(H.shown.filter((x) => x.at === 'pause').length, 1);
});

test('hot, and pictures come late all the same: nothing is made anew between the gong and the end of a round, and the corner takes the level that the round has asked for', () => {
  const HEAVY = phone(4, 9, 1), LATE = { 'two in seven': [2, 7, 9], 'three in ten': [3, 10, 20], 'one in two': [1, 2, 12], 'every one': [1, 1, 9], 'a long one now and then': [1, 40, 90] }; let corners = 0; // run() looks at every picture: see game()
  for (const k of [2, 3]) for (const [n, dev] of Object.entries({ FAST, MID, SLOW, WEAK, HEAVY })) for (const [how, late] of Object.entries(LATE)) { const G = game({ dev }); G.menu(40); G.gong(); G.round(20); G.corner(20); G.say(k); for (const odd of [1, 0, 1]) { G.dev = odd ? stumble(dev, ...late) : dev; const b = G.built.length; G.round(40); G.run(4, { phase: 'count' }); G.round(10); assert.equal(G.built.length, b, `${n}, ${how}, ${k}`); G.corner(12); corners += G.built.length - b; } assert.equal(G.apart, 0, `${n}, ${how}, ${k}: drawn at a level for which nothing was made`); }
  assert.ok(corners > 50, `${corners}`); const G = best(); G.say(2); G.corner(); G.dev = HEAVY; const n = G.built.length; G.round(60); assert.deepEqual(pic(G), [2, 1, 2], 'sixty cannot be: thirty, all alike'); G.corner(5); assert.deepEqual(pic(G), [1, 0.82, 1], 'in the corner one level less'); assert.deepEqual(G.built.slice(n).map((b) => b.at), ['corner']); const t = G.t; G.round(60); assert.equal(slow(G, t), 0, 'and the next round is at sixty'); assert.equal(G.built.length, n + 1);
  const O = best(); O.say(2); O.corner(); O.dev = HEAVY; for (let i = 0; !O.P.owe; i++) { assert.ok(i < 900); O.round(1 / 60); } O.dev = FAST; O.round(20); O.corner(1); assert.deepEqual(pic(O), [2, 1, 1], 'a round that has got over it by itself asks for nothing');
  for (const sec of [3, 4, 5, 6]) { const S = best(); S.say(2); S.corner(); S.dev = HEAVY; S.corner(sec); assert.ok(S.P.trial, 'a lighter picture is being tried when the gong rings'); S.dev = FAST; S.round(20); assert.equal(S.apart, 0); }
  // a level changed with the very last picture of the corner, down and then up: it waits for the next one
  const L = best(), last = () => { for (let i = 0; !L.A.anew; i++) { assert.ok(i < 9000); L.corner(1 / 60); } const b = L.built.length; L.round(20); assert.equal(L.built.length, b); L.corner(0.1); assert.equal(L.built.length, b + 1); }; L.say(2); L.corner(); L.dev = HEAVY; last(); assert.equal(L.P.tier, 1); L.round(20); L.dev = FAST; last(); assert.equal(L.P.tier, 2);
});

test('nothing is made anew where a late picture would be missed, with a page over it or not; in every other place with the next picture', () => {
  const made = (at, sec, o = {}) => { const G = best(); if (at === 'drill' || at === 'lesson') G.A.bout = null; G.run(1, at === 'pause' ? { paused: true } : ['fight', 'count', 'lost'].includes(at) ? { mode: 'fight', phase: at, ...o } : { mode: at, ...o }); const n = G.built.length; G.say(3); G.run(sec); return G.built.length - n; };
  for (const at of INSIDE) for (const sheet of [false, true]) assert.equal(made(at, 8, { sheet }), 0, `${at}, ${sheet}`); for (const at of ['title', 'menu', 'intro', 'corner', 'result', 'pause']) assert.equal(made(at, 0.1), 1, at); // sheet: a fight with a friend goes on under the page
});

test('before the gong there is still time, and under an advertisement nothing is touched', () => {
  const G = game(); G.menu(30); G.A.mode = 'loading'; G.run(1); G.A.scene('fight'); G.A.bout = { match: { phase: 'ready' }, arena: {} }; G.run(3, { mode: 'intro' }); const n = G.built.length, t = G.P.tier; G.say(2); G.run(1); assert.equal(G.P.tier, t - 1); assert.deepEqual(G.built.slice(n).map((b) => b.at), ['intro']);
  const A = game(); A.menu(30); const m = A.built.length; A.A.ads.hushed = true; A.say(3); A.run(20); assert.equal(A.built.length, m); A.say(0); A.A.ads.hushed = false; A.run(1); assert.deepEqual(pic(A), [0, 1, 2]); A.A.ads.hushed = true; const s = A.shown.length; A.run(90); assert.equal(A.shown.length, s); assert.equal(A.heat.rung, 4, 'nor does anything go up'); A.A.ads.hushed = false; A.run(1); assert.equal(A.heat.rung, 3);
});

test('a screen of density 1 has no points to give up: the extras go all the same', () => {
  const G = game({ ratio: [1, 1, 1, 1] }); G.menu(40); G.gong(); G.corner(25); G.round(5); assert.deepEqual(pic(G), [3, 1, 1]); assert.equal(G.out.value, 1); G.say(2); G.round(1); assert.deepEqual(pic(G), [3, 1, 1]); assert.equal(G.out.value, 0); G.corner(5); assert.deepEqual(pic(G), [2, 1, 1]);
});

test('one level lighter is counted from what it was holding, which is not always the whole picture', () => {
  const G = game({ dev: MID }); G.menu(60); G.gong(); G.round(30); G.corner(60); G.round(20); const [tier, scale] = pic(G); assert.ok(tier === 3 && scale < 0.95, `${pic(G)}`); G.say(2); G.round(10); near(G.P.scale, Math.max(0.7, (RATIO[2] * scale) / RATIO[3])); G.corner(60); assert.deepEqual(pic(G), [2, scale, 1], 'and it does not grow under the ceiling'); G.round(30); G.corner(30); assert.deepEqual(pic(G), [2, scale, 1]);
  const T = best(); T.dev = (...a) => FAST(...a) * 2; T.round(2.5); assert.ok(T.P.trial && T.P.scale < 1, 'a lighter picture is being tried'); T.dev = FAST; T.say(2); T.corner(5); assert.deepEqual(pic(T), [2, 1, 1], 'that one is not what the phone was holding');
});

test('very hot: thirty a second, all alike, from the next picture on, and in the corner the lightest level', () => {
  for (const [hz, dev] of [[60, FAST], [120, QUICK], [90, QUICK]]) {
    const G = best({ hz, dev }), n = G.built.length, t = G.t; G.say(3); G.round(20); const gaps = G.gaps(t).slice(1); assert.ok(gaps.length > 550); assert.ok(gaps.every((x) => Math.abs(x - 1000 / 30) < 0.01), `${hz}: ${[...new Set(gaps.map((x) => x.toFixed(1)))]}`); assert.equal(G.P.tier, 3); near(G.P.scale, 0.7); assert.equal(G.built.length, n);
    G.corner(); assert.equal(G.P.tier, 0); assert.equal(G.P.scale, 1); assert.equal(G.built.length, n + 1); G.round(60); assert.equal(G.P.tier, 0); near(G.gaps(G.t - 500).at(-1), 1000 / 30); assert.equal(G.built.length, n + 1);
  }
  const G = best(); G.say(2); G.corner(); assert.equal(G.P.tier, 2); G.say(3); G.round(10); assert.equal(G.P.tier, 2); G.corner(); assert.equal(G.P.tier, 0, 'from hot to very hot'); G.say(2); G.menu(300); assert.deepEqual(pic(G), [0, 1, 2], 'only hot is still hot: nothing goes up');
});

test('cool again: one step at a time, each after a whole minute and at a quiet moment, and at the end what there was', () => {
  const G = proved(), kept = JSON.stringify(G.P.kept), was = pic(G); G.say(3); G.corner(); G.round(20); const t = G.t, n = G.built.length; G.say(1); G.corner(50); G.round(30); assert.deepEqual(pic(G), [0, 1, 2], 'the minute has passed, but in the middle of a round'); assert.equal(G.built.length, n); G.say(0);
  const steps = []; let last = pic(G); const look = () => { const p = pic(G); if (String(p) !== String(last)) steps.push([p, G.t]); last = p; assert.equal(JSON.stringify(G.P.kept), kept, 'what this phone holds is remembered as it was'); };
  for (let i = 0; i < 8; i++) { for (let k = 0; k < 10; k++) { G.corner(1); look(); } for (let k = 0; k < 60; k++) { G.round(1); look(); } } // rounds of a minute, corners of ten seconds
  assert.deepEqual(steps.map((s) => s[0]), [[0, 1, 1], [1, 1, 1], [2, 1, 1], was], 'sixty, then a level at a time'); for (const s of G.built.slice(n)) assert.equal(s.at, 'corner'); steps.reduce((a, s) => { assert.ok(s[1] - a > 60000 - 20, `${(s[1] - a) / 1000} s`); return s[1]; }, t);
  assert.equal(G.P.held, null); assert.equal(G.out.value, 1, 'the extras too'); assert.equal(G.line.hidden, true); assert.equal(G.line.textContent, ''); const b = G.built.length; G.round(300); G.menu(300); assert.equal(G.built.length, b, 'and nothing moves any more');
});

test('a heat that is over leaves no trace: the next fight is the one of a phone that was never hot', () => {
  for (const [n, dev] of Object.entries({ ...PHONES, jumpy: () => FAST })) for (const k of [2, 3]) {
    const [H, C] = [true, false].map((hot) => { const G = game({ dev: dev() }); G.menu(60); G.gong(); G.round(60); G.corner(10); G.round(30); if (hot) { G.say(k); G.round(30); G.corner(10); } G.menu(20); if (hot) G.say(1); G.menu(400); const t = G.t, i = G.shown.length; G.gong(); G.round(60); G.corner(10); G.next = G.shown.slice(i).map((x) => `${Math.round(x.t - t)} ${x.at} ${x.tier} ${x.scale.toFixed(6)} ${x.div} ${x.extra.toFixed(6)}`); return G; });
    const i = C.next.findIndex((x, i) => x !== H.next[i]); assert.ok(C.next.length > 1800); assert.equal(i, -1, `${n}, ${k}: picture ${i}, ${C.next[i]} and after the heat ${H.next[i]}`); assert.deepEqual(H.P.kept.fight, C.P.kept.fight);
  }
  const S = best(); S.say(3); S.corner(); S.say(0); S.dev = (...a) => FAST(...a) * 5; S.corner(61); const t = S.t; assert.equal(S.heat.rung, 3); S.round(20); assert.deepEqual(pic(S), [0, 1, 2], 'cool, but still slow: thirty again and not a lighter picture'); assert.ok(S.since(t).every((x) => x.scale === 1)); S.dev = FAST; S.corner(60); assert.equal(S.P.div, 1);
  for (const k of [2, 3]) { const L = best(); L.round(20); L.say(k); L.round(20); L.corner(); L.say(0); L.corner(250); assert.deepEqual(pic(L), [3, 1, 1]); const t = L.t; L.round(5); L.dev = () => 34; L.round(1); L.dev = FAST; L.round(54); assert.ok(slow(L, t) < 0.02, `one late second after ${k}, and ${slow(L, t)} of the round at thirty`);
    const B = proved(), late = () => { const t = B.t; B.round(5); B.dev = () => 34; B.round(1); B.dev = FAST; B.round(54); return slow(B, t); }; B.say(0, true); B.dev = (...a) => FAST(...a) * 2.2; B.round(10); assert.ok(B.P.even); B.say(k, true); B.round(10); B.corner(); B.dev = FAST; B.say(k); B.round(10); B.say(0); B.corner(250); assert.equal(late(), 0, 'nor what the battery had asked for, if he stopped sparing it meanwhile'); }
  const V = best(), habit = V.P.evenWait; V.say(2); V.dev = (...a) => FAST(...a) * 5; for (let i = 0; i < 6; i++) { V.round(60); V.corner(20); } assert.ok(V.P.div === 2 && V.P.evenWait > 4 * habit, 'late with everything taken away: thirty, and sixty tried less and less often'); V.dev = FAST; V.say(0); V.corner(250); assert.deepEqual([...pic(V), V.P.evenWait], [3, 1, 1, habit]);
});

test('a sensor that cannot make up its mind does not move the picture', () => {
  const G = best(), n = G.built.length; for (let i = 0; i < 60; i++) { G.say(i % 2 ? 1 : 2); if (i % 6 === 5) G.corner(10); else G.round(10); } assert.equal(G.built.length, n + 1, 'ten minutes, one change'); assert.equal(G.P.tier, 2);
  const M = game(); M.menu(30); const m = M.built.length; for (let i = 0; i < 180; i++) { M.say(i % 2 ? 0 : 3); M.menu(10); } assert.equal(M.built.length, m + 1, 'half an hour, one change'); assert.deepEqual(pic(M), [0, 1, 2]);
});

test('a phone that gets hot again every time it has the whole picture back does not get it back every minute', () => {
  const G = game(); G.menu(30); const t = G.t, ups = []; let n = G.built.length; for (let i = 0; i < 120 * 60; i++) { const whole = G.P.tier === 3; G.hot = whole ? (G.hot || 0) + 1 : 0; G.say(G.hot > 180 ? 2 : 1); G.menu(1); if (G.built.length > n) { n = G.built.length; if (G.P.tier === 3) ups.push(G.t); } } // it takes three minutes to heat up, and a second to cool
  const waits = ups.map((x, i) => Math.round((x - (i ? ups[i - 1] : t)) / 60000)); assert.ok(waits.every((x, i) => !i || x >= waits[i - 1] - 1), String(waits)); assert.ok(ups.length <= 10, `${ups.length} times in two hours, after ${waits} minutes`); assert.ok(waits.at(-1) >= 18, String(waits)); assert.ok(Math.max(...waits) <= 20, `but never for ever: ${waits}`);
  G.say(0); G.menu(3000); assert.equal(G.P.tier, 3); G.say(2); G.menu(5); G.say(0); G.menu(58); assert.equal(G.P.tier, 2); G.menu(4); assert.equal(G.P.tier, 3, 'after a long time without heat it is a minute again');
});

test('hot and then very hot are one heat: the wait grows once, and a night without a picture forgets it', () => {
  const whole = (G) => { const t = G.t; for (let i = 0; G.P.tier < 3 || G.P.held; i++) { assert.ok(i < 5400); G.menu(1); } return Math.round((G.t - t) / 60000); };
  for (const way of [[3], [2, 3]]) { const G = best(), waits = [], heat = () => { for (const k of way) { G.say(k); G.menu(20); } }; for (let i = 0; i < 4; i++) { heat(); G.say(0); waits.push(whole(G)); G.menu(30); } assert.deepEqual(waits, [4, 8, 16, 32], `minutes, by way of ${way}`); heat(); G.gone(36000); G.say(0); assert.equal(whole(G), 4, 'and the next day as the first time'); }
});

test('in the background nothing is said, and the minute begins when the page hears of it', () => {
  const G = game(); G.menu(30); G.say(2); G.menu(20); assert.equal(G.P.tier, 2); G.gone(600); G.say(0); G.menu(59); assert.equal(G.P.tier, 2); G.menu(3); assert.equal(G.P.tier, 3);
  const H = game(); H.menu(30); H.say(2); H.menu(20); H.say(1); H.menu(5); H.gone(600); H.menu(0.1); assert.equal(H.P.tier, 3, 'cool before, and all the time that nothing was drawn'); const K = game(); K.menu(30); K.say(2); K.menu(20); K.say(1); K.menu(5); K.gone(600); K.say(2); K.say(1); K.menu(50); assert.equal(K.P.tier, 2, 'hot in between, even without a picture');
});

test('a fight put together while it is hot finds the level it will have, and one level lighter is counted from what each place held', () => {
  const G = game({ host: { heat: { k: 2, low: false } } }); assert.deepEqual([G.P.tier, G.P.scale], [1, 1], 'hot from the start: one under the level where a phone never seen begins'); G.menu(5); assert.equal(G.built.length, 1); G.gong(); assert.equal(G.P.tier, 1); assert.deepEqual(G.P.kept, { menu: [2, 1], fight: [2, 1] });
  const M = game({ dev: MID }); M.menu(60); M.gong(); M.round(30); M.corner(30); M.round(60); const held = [M.P.tier, M.P.scale]; M.menu(20); const kept = JSON.stringify(M.P.kept); M.say(2); M.menu(5); const n = M.built.length; M.A.mode = 'loading'; M.run(1); M.A.scene('fight'); assert.equal(M.P.tier, held[0] - 1); near(M.P.scale, held[1], 1e-9); assert.equal(JSON.stringify(M.P.kept), kept);
  M.A.bout = { match: { phase: 'ready' }, arena: {} }; const b = M.built.length; assert.ok(b - n <= 1); M.run(6, { mode: 'intro' }); M.round(60); assert.equal(M.built.length, b, 'nothing is left to be done after the gong'); const K = game(); K.menu(30); K.A.mode = 'loading'; K.say(3); K.A.scene('fight'); assert.equal(K.P.tier, 0, 'said during the loading: the scene asks again');
  const E = game({ host: { early: { k: 3, low: true } } }); assert.deepEqual([E.heat.k, E.heat.low, E.P.tier], [3, true, 0], 'said before anybody listened');
});

test('what is drawn follows the ceiling, and the level that the phone holds has a name of its own', async () => {
  const { Arena } = await import('../web/src/arena.js'), part = () => ({ uniforms: { uScale: { value: { set() {} } }, uMax: { value: { set() {} } } } }), S = Object.assign(Object.create(Stage.prototype), { canvas: { clientWidth: 390, clientHeight: 844 }, pacer: new Pacer(RATIO, { tier: 3 }), hdr: true, m: { bright: part(), gather: part(), final: part() }, r: { setPixelRatio() {}, setSize() {} } });
  const shadow = { mapSize: { x: 0, set(x) { this.x = x; } }, map: {} }, look = () => { S.resize(true); Arena.prototype.shadowSize.call({ stage: S, key: { shadow }, unmap() {} }); return [S.own, S.tier, S.main.width, S.main.samples, S.softs.length, shadow.mapSize.x, shadow.radius]; }, full = [3, 3, 858, 4, 2, 2048, 2]; globalThis.devicePixelRatio = 3;
  assert.deepEqual(look(), full); S.pacer.limit(4, false, false); assert.deepEqual(look(), full, 'nothing before a quiet moment'); S.pacer.settle(); assert.deepEqual(look(), [3, 0, 390, 2, 0, 1024, 1]); S.pacer.limit(0, false, false); assert.deepEqual(look(), full); delete globalThis.devicePixelRatio;
  const G = best(); G.say(3); G.corner(); G.A.stage.log = null; G.round(10); assert.deepEqual([G.A.stage.own, G.A.stage.tier, G.A.stage.pulse.tier], [3, 0, 0], 'and the report tells the one that is drawn');
});

test('what is put together once and stays (the halls, the globe, who stands in the menus) is made for the level that the phone holds', async () => {
  const THREE = await import('three'), from = (f) => import(`../web/src/${f}.js`), [{ Arena }, { Cast }, { Globe }, { Gym }, { Lobby }, { LOOKS }, { loadMasks }] = await Promise.all(['arena', 'cast', 'globe', 'gym', 'lobby', 'looks', 'skin'].map(from)), page0 = globalThis.document, canvases = [];
  const ctx = (c) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'canvas' ? c : /ImageData$/.test(String(k)) ? (x, y, w = x, h = y) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); // it takes every stroke and gives back an empty picture
  THREE.PMREMGenerator.prototype.fromScene = () => new THREE.WebGLRenderTarget(4, 4); THREE.PMREMGenerator.prototype._compileMaterial = () => {}; globalThis.Image = class { naturalWidth = 8; naturalHeight = 8; async decode() {} };
  globalThis.document = { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => (c.ctx ??= ctx(c)); canvases.push(c); return c; }, createElementNS: () => ({ style: {} }) }; await loadMasks(undefined, true);
  const made = (own, tier) => {
    const stage = { own, tier, aspect: 0.46, r: new Proxy({}, { get: () => () => null }), fx: { exposure: 1, sat: 1, lift: new THREE.Color(), gain: new THREE.Color() } }, set = { sound: {}, set: {}, place: '' }, points = (A) => { let n = 0; A.group.traverse((o) => { n += o.geometry?.attributes.position?.count || 0; }); return n; };
    const cast = new Cast(stage), who = (id) => ({ id, look: { ...LOOKS[id] }, style: id }); cast.player(who('fulmine')); const he = cast.A.layers; cast.reshape(who('volpe')); const lobby = new Lobby(stage, cast, set), at = canvases.length; try { Object.assign(Object.create(Globe.prototype), { stage }).sea(); } catch { /* the rest of the globe is not here */ }
    return { referee: cast.C.layers, he, reshaped: cast.A.layers, gym: new Gym(stage, cast, set).fx.drops.n, lobby: lobby.fx.drops.n, sparks: lobby.palace.embers.geometry.attributes.position.count, palace: points(lobby.palace), hall: points(new Arena('teatro', stage)), sea: canvases[at].width };
  };
  const { Bout } = await from('bout'), { foe } = await from('roster'), fight = (own, tier) => { const stage = { own, tier, aspect: 0.46, r: new Proxy({}, { get: () => () => null }), fx: {} }, B = new Bout({ stage, arena: { enter() {}, leave() {}, lone() {} }, player: { id: 'fulmine', look: LOOKS.fulmine, stats: {}, perks: {} }, foe: foe('volpe'), set: { blood: 1 } }); return [B.A.layers, B.B.layers, B.fx.drops.n]; };
  try { assert.deepEqual(fight(3, 0), fight(0, 0), 'who is made for one fight only is made for the level that is drawn'); assert.notDeepEqual(fight(3, 3), fight(3, 0)); const full = made(3, 3), light = made(0, 0); assert.deepEqual(made(3, 0), full, 'a hot phone draws less of the same things'); for (const k in full) assert.ok(full[k] > light[k], `${k}: ${full[k]}, and on a light phone ${light[k]}`); } finally { globalThis.document = page0; }
});

test('what he has chosen by hand stays: only the sixty count', () => {
  const G = best({ hz: 120, dev: QUICK }); G.corner(20); assert.equal(G.P.div, 1); G.A.career.s.set.quality = 2; G.A.quality(); G.corner(20); const n = G.built.length; G.say(3); G.corner(30); G.round(10); assert.deepEqual(pic(G), [3, 1, 2], 'the level and the extras are his, and not thirty'); assert.equal(G.out.value, 1); assert.equal(G.built.length, n); assert.equal(G.line.hidden, true, 'nothing is lighter, and nothing is said');
  G.corner(1); G.A.career.s.set.quality = 0; G.A.quality(); G.corner(2); assert.deepEqual(pic(G), [0, 1, 4], 'left to the game again'); assert.equal(G.line.textContent, T.heat.hot); G.A.career.s.set.quality = 1; G.A.quality(); G.corner(2); assert.deepEqual(pic(G), [0, 1, 2]);
  const L = best(); L.say(2); L.corner(5); L.A.career.s.set.quality = 2; L.A.quality(); L.corner(5); assert.deepEqual(pic(L), [3, 1, 1]); const R = best(); for (const [rate, div] of [[1, 1], [2, 1], [0.5, 2]]) { R.P.prefer(rate); R.say(3); R.corner(5); assert.deepEqual(pic(R), [0, 1, div], `the pace is his (${rate}), the level is not`); } R.P.prefer(0); R.corner(2); assert.deepEqual(pic(R), [0, 1, 2]);
  const F = best({ hz: 120, dev: QUICK }); F.P.prefer(2); F.corner(5); near(F.gaps(F.t - 500).at(-1), 1000 / 120); F.say(2); F.corner(5); near(F.gaps(F.t - 500).at(-1), 1000 / 60);
});

test('under the ceiling the pacer goes on as ever: lighter still where that is not enough, and never above', () => {
  const G = best(); G.say(2); G.corner(); G.dev = SLOW; G.round(60); assert.ok(G.P.tier <= 2 && SLOW(G.P.tier, G.P.scale) <= 1000 / 60, `${pic(G)}`); assert.ok(G.P.scale < 1); G.dev = FAST; const n = G.built.length; for (const [mode, phase] of [['fight', 'count'], ['ko', 'lost']]) G.run(30, { mode, phase }); assert.equal(G.built.length, n); assert.ok(G.P.load < 1.7 - 1e-3, 'nothing richer in a count, while it is hot'); G.corner(60); assert.deepEqual(pic(G), [2, 1, 1]); G.menu(200); assert.equal(G.P.tier, 2);
  const W = game({ dev: WEAK }); W.menu(60); W.gong(); W.round(20); const t = W.P.tier; assert.equal(t, 0); W.say(2); W.corner(); assert.equal(W.P.tier, 0, 'never under the lightest'); assert.equal(W.line.hidden, true, 'and where nothing is taken away nothing is said'); W.say(3); const h = W.t; W.corner(240); assert.equal(W.P.tier, 0); assert.ok(W.since(h + 100).every((x) => x.div === 2), 'and the thirty it needs anyway are not sixty tried again now and then'); assert.equal(W.line.hidden, false);
});

// ---- the battery spared ----
/** What the pictures are from now on: how many of each gap, and how much is drawn. */
const after = (G, t) => { const m = {}; for (const x of G.gaps(t)) { const k = Math.round(x); m[k] = (m[k] || 0) + 1; } return m; };

test('an iPhone that spares its battery slows the page down to thirty: nobody asks the screen, and the picture stays whole', () => {
  const G = proved(), t = G.t, n = G.built.length; G.hz = 30; G.say(0, true); G.round(60); assert.equal(G.empty, 0, 'no beat without a picture'); assert.deepEqual(after(G, t), { 33: 1799 }); assert.deepEqual(pic(G), [3, 1, 2]); assert.equal(Math.round(1000 / G.P.gap), 30, 'and thirty is what is aimed for'); assert.equal(G.out.value, 1); assert.equal(G.P.tried, 0); assert.equal(G.built.length, n); assert.equal(G.line.textContent, T.heat.low); assert.equal(G.line.hidden, false);
  G.run(2, { paused: true }); assert.equal(Math.round(1000 / G.P.sync), 30, 'the pace of the screen shows by itself where nothing is drawn'); G.run(1, { paused: false }); G.corner(60); G.round(120); assert.deepEqual(pic(G), [3, 1, 1]); assert.equal(G.empty, 0); assert.equal(G.out.value, 1); const u = G.t; G.hz = 60; G.say(0, false); G.round(30); assert.ok(after(G, u)[17] > 1790, JSON.stringify(after(G, u))); assert.deepEqual(pic(G), [3, 1, 1]); assert.equal(G.line.hidden, true); assert.equal(G.built.length, n);
  const Q = proved({ host: null }); Q.hz = 30; Q.round(30); assert.ok(Q.empty > 0, 'where nobody tells, the screen has to be asked'); const open = (pacer) => { const S = game({ hz: 30, pacer, host: { heat: { k: 0, low: true } } }); S.menu(20); S.gong(); S.corner(30); S.round(20); assert.deepEqual(pic(S), [3, 1, 1], 'on since before the game was opened: as rich as ever'); assert.equal(Math.round(1000 / S.P.sync), 30); assert.equal(S.P.tried, 0); return S.empty; };
  assert.equal(open({ memo: { menu: [3, 1, 1], fight: [3, 1, 1] } }), 0, 'a phone that has held it another day'); assert.equal(open({}), 7, 'one never seen: the screen is asked once, in the menu');
});

test('...and if it did not, and the phone were only slower: thirty all alike, and as sharp as before', () => {
  const G = proved(), t = G.t, n = G.built.length; G.dev = (...a) => FAST(...a) * 2.2; G.say(0, true); G.round(3.5); assert.ok(G.P.div === 2 && G.P.even, 'three seconds are enough to know: as many as for any even pace'); G.round(56.5); assert.equal(G.empty, 0); assert.deepEqual(after(G, t), { 33: G.gaps(t).length }); assert.deepEqual(pic(G), [3, 1, 2]); assert.equal(G.built.length, n); assert.equal(G.P.tried, 0); assert.equal(G.out.value, 1, 'with everything that had held'); const u = G.t; G.dev = FAST; G.say(0, false); G.round(20); assert.ok(after(G, u)[17] > 1180); assert.deepEqual(pic(G), [3, 1, 1]);
  const S = proved(); S.dev = stumble(FAST, 2, 5, 9); const v = S.t; S.say(0, true); S.round(60); assert.deepEqual(pic(S), [3, 1, 2], 'two late in five: thirty as well'); assert.equal(S.out.value, 1); assert.ok(after(S, v + 5000)[33] > 1600); S.dev = FAST; S.say(0, false); S.round(2); assert.equal(S.P.div, 1, 'sixty again at once');
  const L = proved(); L.dev = (...a) => FAST(...a) * 2.2; L.round(2.5); assert.ok(L.P.scale < 1, 'the phone is slow a moment before the app says why'); L.say(0, true); L.round(0.05); assert.equal(L.P.scale, 1, 'and the picture is whole again'); L.round(30); assert.deepEqual(pic(L), [3, 1, 2]); L.say(0, false); L.round(30); assert.equal(L.P.div, 1); assert.ok(L.P.load < 1.7, 'still slow when he spares no more: then it is the phone, and it is judged as ever'); L.dev = FAST; L.corner(60); assert.deepEqual(pic(L), [3, 1, 1]);
});

test('an average phone that spares its battery fights at sixty as before: a picture that has not held yet is judged as ever, and is nobody’s will', () => {
  const PHONE = { MID, 'seventeen ms for the whole picture': phone(3, 2.65, 0.45), SLOW, 'a round is heavier': (t, s, at) => MID(t, s) * (at === 'fight' ? 1.2 : 1), 'a corner is heavier': (t, s, at) => SLOW(t, s) * (at === 'corner' ? 1.35 : 1), 'the extras are too much': (t, s, at, extra) => FAST(t, s) + 3 + 5 * extra, 'a wave as long as a round': (t, s, at, extra, now) => MID(t, s) * (1 + 0.15 * Math.sin((now / 60000) * 2 * Math.PI)) };
  const three = (dev, when, platform = 'android') => { const G = game({ host: { platform } }); G.dev = (t, s, now) => dev(t, s, G.at, G.out.value, now); G.say(0, when === 0); G.menu(30); for (let f = 0; f < 3; f++) { G.gong(); if (when === 1 && !f) G.say(0, true); for (let r = 0; r < 3; r++) { G.round(60); G.corner(12); } G.menu(30); if (when === 2 && !f) G.say(0, true); } return G; }; // three fights; it is on from the start, from the first round, from after the first fight
  for (const [n, dev] of Object.entries(PHONE)) { const off = three(dev, -1); for (const [when, platform] of [[0], [1], [2], ...(dev === MID ? [[0, 'ios'], [1, 'ios']] : [])]) { const on = three(dev, when, platform), how = `${n}, ${when}: ${slow(on)}, ${pic(on)} and not ${pic(off)}`; assert.ok(slow(on) < 0.05, how); assert.deepEqual(pic(on), pic(off), how); assert.ok(on.missed <= off.missed + 7, `${how}: ${on.missed} beats of a round given to the screen, and ${off.missed} without`); /* one question more in three fights, at most */ } }
  const E = game({ host: { heat: { k: 0, low: true } } }); E.dev = (t, s) => FAST(t, s) + 3 + 5 * E.out.value; for (let i = 0; i < 3; i++) { E.gong(); E.corner(25); E.round(30); E.menu(5); } assert.equal(E.out.value, 0); E.say(0, false); E.dev = FAST; E.gong(); E.corner(20); assert.equal(E.out.value, 1, 'the extras lost while he spares it are not lost for the days in which he does not');
  const D = game({ pacer: { memo: { menu: [3, 1, 1], fight: [3, 1, 1] } }, host: { heat: { k: 0, low: true } } }); D.dev = (t, s) => FAST(t, s) + 3 + 5 * D.out.value; for (let i = 0; i < 2; i++) { D.menu(60); D.gong(); D.round(60); D.corner(12); D.round(60); } assert.deepEqual([slow(D), slow(D, 0, 'menu'), D.out.value, ...pic(D)], [0, 0, 0, 3, 1, 1], 'a picture held another day, without its extras');
  for (const from of [best, proved]) for (const n of [1, 2, 5, 15, 40, 54]) { const G = from(); G.say(0, true); G.round(5); let i = 0; G.dev = (...a) => (i++ < n ? 34 : FAST(...a)); G.round(60); assert.deepEqual(pic(G), [3, 1, 1]); assert.equal(slow(G), 0, `a hiccup of ${n} pictures`); } // each takes three beats: the longest is of 2.7 seconds, and it takes three
  const C = proved(); C.say(0, true); C.dev = () => 20; C.corner(); const t = C.t; C.round(2.4); C.dev = FAST; C.round(40); assert.equal(slow(C, t), 0, 'nor does a corner that was late count for the round');
  // The next evening: what it held for ten seconds of action is where it begins, and no proof. What it held for a minute is, and that is written down (only where an app tells).
  const evening = (dev, low, memo) => { const G = game({ pacer: { memo } }); G.dev = (t, s, now) => dev(t, s, now); G.say(0, low); G.menu(30); for (let f = 0; f < 2; f++) { G.gong(); for (let r = 0; r < 3; r++) { G.round(60); G.corner(12); } G.menu(30); } return G; }, again = (o) => JSON.parse(JSON.stringify(o));
  for (const base of [MID, SLOW]) { const dev = (t, s, now) => base(t, s) * (1 + 0.1 * Math.sin((now / 100000) * 2 * Math.PI)), memo = again(evening(dev, false).P.kept), off = evening(dev, false, memo), on = evening(dev, true, memo); assert.equal(memo.fight.length, 2); assert.ok(slow(on) < 0.05, `${slow(on)} of the next evening at thirty`); assert.deepEqual(pic(on), pic(off)); }
  assert.deepEqual([proved(), best(), proved({ host: null })].map((G) => again(G.P.kept).fight), [[3, 1, 1], [3, 1], [3, 1]]); const memo = again(evening(FAST, false).P.kept), R = evening((...a) => FAST(...a) * 2.2, true, memo); assert.deepEqual(memo, { menu: [3, 1, 1], fight: [3, 1, 1] }, 'in the menus too, of half a minute each'); assert.ok(R.shown.every((x) => x.tier === 3 && x.scale === 1), 'slowed by the saver from the first picture of the evening: as sharp as ever'); assert.deepEqual([R.P.tried, R.empty], [0, 0]); assert.ok(slow(R) > 0.95 && slow(R, 0, 'menu') > 0.9, 'and thirty');
  const M = game(); M.menu(90); assert.ok(M.P.sure && M.P.known); M.A.scene('fight'); assert.ok(!M.P.sure && !M.P.known, 'what has held in the menu says nothing about a fight'); M.A.scene('menu'); assert.ok(M.P.known);
  const V = game({ pacer: { memo: { menu: [3, 1], fight: [3, 1] } } }); for (let i = 0; i < 2; i++) { V.menu(25); assert.ok(!V.P.known); V.gong(); V.round(5); V.A.scene('menu'); } V.menu(15); assert.ok(V.P.known, 'half a minute and half a minute are a minute'); V.A.scene('fight'); V.P.memo.menu.scale = 0.9; V.A.scene('menu'); assert.equal(V.P.same, 0, 'but only of the same picture');
});

test('at the edge between sixty and thirty the pace does not flutter', () => {
  const beat = (ms) => () => (t, s, now) => (Math.floor(now / ms) % 2 ? 20 : 13), EDGE = { 'a second of 13 ms, a second of 20': [beat(1000), 1], 'five seconds each': [beat(5000), 1], 'two in five': [() => stumble(() => 13, 2, 5, 7), 1], 'one in three': [() => stumble(() => 13, 1, 3, 7), 0] }; // one late in three: sixty is still the better pace, as where nobody tells
  for (const [n, [dev, most]] of Object.entries(EDGE)) { const G = proved(), b = G.built.length; G.say(0, true); G.dev = dev(); const t = G.t; G.round(180); const S = G.since(t), turns = S.filter((x, i) => i && x.div !== S[i - 1].div).length; assert.equal(turns, most, `${n}: ${turns}`); assert.deepEqual(pic(G), [3, 1, 1 + most], n); assert.equal(G.empty, 0); assert.equal(G.built.length, b); const u = G.t; G.menu(180); const M = G.since(u), again = M.filter((x, i) => i && x.div !== M[i - 1].div).length; assert.ok(again <= 9, `in the menus sixty are tried once in a while: ${n}, ${again}`); }
});

test('late for thirty too is another matter: that is the phone, and the picture gets lighter as ever', () => {
  for (const [n, dev] of [['WEAK', WEAK], ['ten and nineteen', phone(10, 19)]]) { const G = proved(); G.dev = dev; G.say(0, true); G.round(60); assert.ok(dev(G.P.tier, G.P.scale) <= 1000 / 30 + 1e-6, `${n}: ${pic(G)}`); assert.ok(G.P.load > 1, 'but no more than thirty ask for'); near(G.gaps(G.t - 1000).at(-1), 1000 / 30); assert.equal(G.empty, 0, 'and nobody asks the screen'); const [on, off] = [true, false].map((low) => { const V = game({ dev, host: { heat: { k: 0, low } } }); V.menu(60); V.gong(); V.round(30); return [pic(V), V.empty]; }); assert.deepEqual(on, off, 'one never seen: as when he spares nothing'); }
  const J = proved(); J.say(0, true); let i = 0; J.dev = (...a) => FAST(...a) * (++i % 3 ? 1 : 4.5); J.round(60); assert.equal(J.P.div, 2); assert.ok(J.P.load < 2, 'one picture in three late for thirty');
  for (const rate of [1, 2]) { const H = proved(); H.P.prefer(rate); H.round(65); H.hz = 30; H.say(0, true); H.round(60); assert.deepEqual(pic(H), [3, 1, 1], `a pace chosen by hand: ${rate}`); assert.equal(H.empty, 0); assert.equal(Math.round(1000 / H.P.gap), 30); const Q = proved(); Q.P.prefer(rate); Q.dev = stumble(FAST, 2, 5, 9); Q.say(0, true); Q.round(60); assert.deepEqual(pic(Q), [3, 1, 1], `two late in five, ${rate}`); H.hz = 60; H.say(0, false); H.round(5); near(H.gaps(H.t - 500).at(-1), 1000 / 60); }
});

test('on Android to spare the battery is never more than sixty; on an iPhone the page has nothing to add', () => {
  for (const [platform, div] of [['android', 2], ['ios', 1]]) { const G = game({ hz: 120, dev: QUICK, host: { platform } }); G.menu(40); assert.equal(G.P.div, 1); G.say(0, true); G.menu(30); assert.deepEqual(pic(G), [3, 1, div], platform); G.say(0, false); G.menu(30); assert.deepEqual(pic(G), [3, 1, 1]); }
  const G = game({ hz: 120, dev: QUICK, host: { platform: 'android' } }); G.menu(40); G.hz = 60; G.say(0, true); G.menu(5); assert.deepEqual(pic(G), [3, 1, 2], 'the screen has slowed down with it'); near(G.gaps(G.t - 500).at(-1), 1000 / 60); assert.equal(G.empty, 0); G.hz = 120; G.say(0, false); G.menu(10); assert.deepEqual(pic(G), [3, 1, 1]);
});

test('hot and sparing at once: the lower of the two, and both are said', () => {
  const G = best(); G.hz = 30; G.say(3, true); G.round(20); G.corner(5); assert.deepEqual(pic(G), [0, 1, 2]); assert.equal(G.line.textContent, `${T.heat.hot} ${T.heat.low}`); near(G.gaps(G.t - 500).at(-1), 1000 / 30); G.hz = 60; G.say(3, false); G.corner(5); assert.deepEqual(pic(G), [0, 1, 2]); near(G.gaps(G.t - 500).at(-1), 1000 / 30); G.say(0); G.corner(250); assert.deepEqual(pic(G), [3, 1, 1]);
});

// ---- where nobody tells ----
test('a browser, and an app that cannot tell: the pacer decides as at b9f73a2, picture by picture', () => {
  const src = readFileSync(new URL('./pacer-before.mjs', import.meta.url)), old = src.subarray(src.indexOf('\n') + 1); assert.equal(createHash('sha1').update(`blob ${old.length}\0`).update(old).digest('hex'), '0cf5a7f6a5456f68243059b169faaffc59e8699c', 'it is that one, unchanged');
  let pictures = 0, tiers = 0; for (const hz of [60, 90, 120]) for (const [name, dev] of Object.entries(PHONES)) for (const pacer of [{}, { rate: 1 }, { tier: 3, auto: false }, { memo: { fight: [1, 0.8], menu: [3, 1] } }]) {
    const was = story(game({ kind: Before, host: null, dev: dev(), hz, pacer })), web = story(game({ host: null, dev: dev(), hz, pacer })), n = `${name}, ${hz}, ${JSON.stringify(pacer)}`; pictures += was.shown.length; tiers += was.built.length;
    const i = was.shown.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(web.shown[k])); assert.equal(i, -1, `${n}: picture ${i}, ${JSON.stringify(was.shown[i])} and now ${JSON.stringify(web.shown[i])}`); assert.equal(web.shown.length, was.shown.length); assert.deepEqual(web.built, was.built, n); assert.deepEqual(web.P.kept, was.P.kept); assert.equal(web.empty, was.empty);
    if (hz === 60) { const G = game({ host: { caps: MUTE, heat: { k: 3, low: true }, early: { k: 3, low: true } }, dev: dev(), hz, pacer }); assert.equal(G.win.__oathHost.heat, undefined); G.say(3, true); story(G); assert.deepEqual(G.shown, was.shown, `${n}, in an app that cannot tell`); assert.equal(G.heat.line, ''); assert.equal(G.heat.state, null); }
  }
  assert.ok(pictures > 1.3e6 && tiers > 500, `${pictures} pictures, ${tiers} times made anew`);
});

// ---- the words ----
test('what the app says is believed only as the contract writes it', () => {
  const G = game(); for (const d of [{ k: 4 }, { k: -1 }, { k: 1.5 }, { k: '2' }, { k: null }, { k: NaN }, { low: 1 }, { low: 'yes' }, {}, { heat: 3 }]) G.win.__app.emit('app.heat', d); G.menu(1); assert.deepEqual([G.heat.k, G.heat.low, G.heat.rung], [0, false, 0]); G.win.__app.emit('app.heat', { k: 2 }); assert.deepEqual([G.heat.k, G.heat.low], [2, false]); G.win.__app.emit('app.heat', { low: true }); assert.deepEqual([G.heat.k, G.heat.low], [2, true]);
  const bad = new Heat({ stage: { pacer: new Pacer(RATIO) } }, new Bridge({ __oathHost: { v: 1, platform: 'ios', caps: ['heat'], heat: 'hot' } })); assert.deepEqual([bad.on, bad.k, bad.low], [true, 0, false]); assert.deepEqual(page({ heat: { k: 1 } }).__oathHost.heat, { k: 1, low: false });
});

test('one line in the options, under the quality of the picture, only while it is true; and both in the report', () => {
  const G = game(), draw = (app) => { let h = ''; Ui.prototype.options.call({ c: { s: { set: { quality: 0, rate: 0 } } }, app: { input: {}, home: {}, host: { privacy: {} }, stage: G.A.stage, ...app }, set: (x) => { h = x; } }, 'pause'); return h; };
  G.menu(30); const quiet = draw({ heat: G.heat }); assert.ok(quiet.includes(`${T.options.qualityHint}</p><p class="small pulse" data-o="heat" style="color:var(--gold)" hidden></p>`)); G.say(2, true); G.menu(1); assert.ok(draw({ heat: G.heat }).includes(`${T.options.qualityHint}</p><p class="small pulse" data-o="heat" style="color:var(--gold)">${T.heat.hot} ${T.heat.low}</p>`)); assert.equal(draw({ heat: game({ host: null }).heat }), draw({}), 'in a browser the page is the one of before');
  assert.equal(T.heat.hot, 'Il telefono è caldo: grafica più leggera finché si raffredda.'); assert.equal(T.heat.low, 'Risparmio energetico acceso: il telefono limita le immagini al secondo.'); assert.equal(T.heat.was, 'Il telefono si è raffreddato da poco: la grafica torna piena un passo alla volta.');
  const env = { version: 'x', device: 'iPhone', ios: true, os: '18.2', where: 'app', gpu: '', screen: [390, 844], dpr: 3, hz: 60, aim: 60, rate: 0, quality: 0, ctrl: 0, pad: '', by: 'touch' }, say = (o = {}, p = null) => T.diag.text(p, { ...env, heat: G.heat.state, ...o }); let r = say(); assert.match(r, /^Telefono: caldo\. Risparmio energetico: acceso\. La grafica è più leggera/m); assert.match(r, /^→ Il telefono è caldo/m); assert.match(r, /^→ Il risparmio energetico è acceso/m);
  G.say(0, false); G.menu(1); r = say(); assert.match(r, /^Telefono: fresco\. Risparmio energetico: spento\. Il telefono si è raffreddato da poco/m); assert.deepEqual([G.line.textContent, G.line.hidden], [T.heat.was, false], 'cool, and still lighter: the line does not say that it is hot'); assert.ok(draw({ heat: G.heat }).includes(`>${T.heat.was}</p>`)); G.say(1, true); G.menu(1); assert.equal(G.line.textContent, `${T.heat.was} ${T.heat.low}`); G.say(2, false); G.menu(1); assert.equal(G.line.textContent, T.heat.hot); G.say(0); G.menu(1); assert.doesNotMatch(r, /→ Il (telefono è caldo|risparmio)/); G.menu(70); assert.match(say(), /^Telefono: fresco\. Risparmio energetico: spento\.$/m); assert.deepEqual([G.line.textContent, G.line.hidden], ['', true]); assert.equal(say({ heat: null }), say({ heat: undefined })); assert.doesNotMatch(say({ heat: null }), /Telefono|risparmio/i);
  assert.match(say({ heat: null, hz: 30 }), /→ Lo schermo mostra 30 immagini al secondo: su iPhone di solito è il Risparmio energetico/); assert.match(say({ hz: 30 }), /anche se il risparmio energetico è spento/); assert.doesNotMatch(say({ hz: 30, heat: { k: 0, low: true, eased: false } }), /di solito è|anche se/);
  const F = best(); F.A.stage.log = null; F.round(30); F.say(2); F.round(30); let p = F.A.stage.pulse; near(p.pace.hot, 0.5, 0.01); assert.equal(p.pace.light, 0, 'not put down to pictures that were late'); r = say({ heat: F.heat.state }, p); assert.match(r, /Nell’ultimo incontro la grafica è stata più leggera per il calore \(50% del tempo\)\./); assert.match(r, /^Regolatore: in questo incontro l’immagine non è mai stata alleggerita per il ritardo\.$/m); F.A.stage.log = null; F.say(0); F.corner(70); F.round(30); p = F.A.stage.pulse; assert.match(say({ heat: null }, p), /mai stata alleggerita\.$/m);
});

test('nothing of it leaves the phone', () => {
  const read = (f) => readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8'), heat = read('heat.js'); assert.doesNotMatch(heat, /metrics|fetch|remote|localStorage|\.tell\(|\.ask\(['"]|store/); for (const f of ['metrics.js', 'outside.js', 'remote.js', 'account.js', 'faults.js', 'challenge.js', 'career.js']) assert.doesNotMatch(read(f), /\.heat\b|app\.heat/, f);
});
