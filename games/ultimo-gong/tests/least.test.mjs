// «Minima», the picture under the lightest tier: for a phone on which even that one has fallen, and for whoever asks for it in the options. What it gives up, what the card is asked to hold, how the choice is written in the save, and that nobody else sees any difference.
// Run: node --test tests/least.test.mjs. The scenes are the ones of the game, on a card that does nothing (card.mjs). How it looks and how long it takes: tests/falls.mjs, in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { held, Sheet } from './card.mjs';
import { LEVELS, weigh, weighed } from '../tools/card_weight.mjs';
import { LEAST as PIC, plan } from '../web/src/falls.js';

const src = (f) => import(`../web/src/${f}.js`), [{ LEAST }, { choosePicture, isSave, pictureOf, repair, whole }, { T }] = await Promise.all(['quality', 'career', 'text'].map(src)), box = new Map(); globalThis.localStorage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => { box.set(k, String(v)); }, removeItem: (k) => { box.delete(k); } };
const seen = {}, MB = 1048576; let S = null;
const mine = await weigh('minima', (scene, stage) => {
  S = stage; const b = [...held.tex.values()].map((r) => r.b); seen[scene] = { big: Math.max(...b), large: b.filter((x) => x > 3.5 * MB).length, main: { type: stage.main.texture.type, samples: stage.main.samples }, targets: stage.rt.length, shadows: stage.r.shadowMap.enabled, samples: Math.max(0, ...[...held.rb.values()].map((r) => r.s)) };
});

test('what the card is asked to hold: in every scene less than half of what the lightest tier asks for, after the same falls', () => {
  const two = weighed('due'); for (const k of ['menu', 'map', 'fight', 'gym']) assert.ok(mine[k].all < two[k].all * 0.5, `${k}: ${mine[k].all} MB, and ${two[k].all} with the lightest tier`);
  assert.ok(mine.fight.all < 85 && mine.menu.all < 85, `${mine.fight.all} in a fight, ${mine.menu.all} in the menu`); assert.ok(mine.fight.programs < two.fight.programs && mine.fight.calls < two.fight.calls, 'fewer shaders and fewer orders');
});
test('no map of the shadows, one sample for each point, a target of four bytes and only that one; the canvas of the ring is the only sheet that stays whole', async () => {
  const THREE = await import('../web/vendor/three.module.js'); for (const [k, r] of Object.entries(seen)) { assert.deepEqual([r.main.type, r.main.samples, r.targets, r.shadows, r.samples], [THREE.UnsignedInt101111Type, 0, 1, false, 0], k); assert.equal(mine[k].shadows, 0, k); assert.ok(r.big <= (1024 * 1024 * 4 * 4) / 3 + 100, `${k}: a sheet of ${(r.big / MB).toFixed(1)} MB`); }
  assert.ok(seen.fight.big > 1024 * 1024 * 4, 'the canvas under their boots has all its points'); assert.deepEqual(['menu', 'fight', 'gym', 'map'].map((k) => seen[k].large), [1, 1, 0, 0], 'and it is alone');
});
test('what leaves the screen leaves the card too, and is there again when it comes back; what the card has drawn itself stays', async () => {
  // Each place by itself, and with the same card: on a phone that has never fallen everything waits there.
  const [{ Globe }, { Gym }, { Lobby }, { Cast }, { Career }] = await Promise.all(['globe', 'gym', 'lobby', 'cast', 'career'].map(src)), p = new Career(undefined, {}).player(), cast = new Cast(S), o = { sound: null, set: { blood: true, shake: 1, aid: 1, cam: 0, camLive: true }, on() {} }; cast.player(p);
  const map = new Globe(S), gym = new Gym(S, cast, o), hall = new Lobby(S, cast, o); gym.player(p); hall.player(p); const on = { map: () => { map.enter(); map.window(0, 60, 390, 400); return map; }, gym: () => { gym.enter(); gym.start('bag', { level: 1, seed: 3, player: p }); return gym; }, hall: () => { hall.enter(); hall.show('home', { cut: true }); return hall; } };
  for (const [k, enter] of Object.entries(on)) { const there = () => { const w = enter(); w.update(0.05); w.render(); w.render(); const n = held.tex.size; w.leave(); return [n, n - held.tex.size]; }; S.lean = false; const [all, gone] = there(); assert.equal(gone, 0, `${k}: it waits on the card`); S.lean = true; assert.ok(there()[1] >= { map: 1, gym: 4, hall: 20 }[k], `${k}: its pictures leave the card`); S.lean = false; assert.equal(there()[0], all, `${k}: and they are all there again`); } S.lean = true;
  assert.ok(mine.map.textures < mine.menu.textures * 0.5, `the hall is still there on the map: ${mine.map.textures} MB`); assert.ok(Math.abs(mine['menu again'].textures - mine.menu.textures) < 5, `${mine['menu again'].textures} MB the second time, ${mine.menu.textures} the first`);
  const { crowdAtlas } = await src('crowd'), P = S.r.properties; assert.ok(held.tex.has(P.get(crowdAtlas(S.r).texture).__webglTexture), 'nobody could draw the people of the hall again');
  // After any fall, and on a phone with little memory; never where it has never fallen: there the hall waits on the card, and is back without a jump.
  assert.deepEqual(Object.entries(LEVELS).map(([k, a]) => [k, plan(...a).lean]), [['alta', false], ['auto', false], ['uno', true], ['leggera', false], ['due', true], ['minima', true]]); assert.deepEqual([plan(0, { low: 1 }).lean, plan(0, { low: 2 }).lean, plan(2, { low: 2 }).lean, plan(3).lean, plan(1, { step: 1 }).lean], [true, true, false, true, true]);
  const { letGo } = await src('stage'), gone = []; const tex = (n, o = {}) => ({ isTexture: true, dispose: () => gone.push(n), ...o }), m = { map: tex('map'), roughness: 1, uniforms: { a: { value: tex('a') }, b: { value: [tex('b0'), null, tex('b1')] }, c: { value: 3 }, drawn: { value: tex('drawn', { isRenderTargetTexture: true }) } }, userData: { u: { d: { value: tex('d') }, e: { value: null } } } };
  letGo({ traverse: (f) => [{}, { material: m }, { material: [{ map: tex('m2') }] }].forEach(f) }); assert.deepEqual(gone.sort(), ['a', 'b0', 'b1', 'd', 'm2', 'map']);
});
test('it comes and goes while the game is open: what is drawn, the shadows, and the points that it may give up', async () => {
  const see = () => [S.pic, LEAST.on, LEAST.half, S.r.shadowMap.enabled, S.rt.length, S.main.samples, S.pacer.auto, S.pacer.top]; S.choose(0, false, 3); assert.deepEqual(see(), [0, false, 1, true, 8, 2, false, 3]); const whole_ = S.pacer.lowest; S.choose(2, true, 3); assert.deepEqual(see().slice(0, 6), [2, false, 1, true, 10, 4]);
  S.choose(PIC, true, PIC); assert.deepEqual(see(), [-1, true, 0.5, false, 1, 0, true, 0]); assert.equal(whole_, 1, 'at the lightest tier a phone never draws fewer points than its page has'); const n = S.w * S.h * S.pacer.lowest ** 2; assert.ok(n > 180000 && n < 200000, `${Math.round(n)} points at the least`); S.choose(PIC, true, PIC); assert.equal(S.pic, -1);
});
test('a card that cannot draw in four bytes has the target of always', async () => {
  const { Stage } = await src('stage'), THREE = await import('../web/vendor/three.module.js'), ask = (has, whole) => { const s = Object.assign(Object.create(Stage.prototype), { r: { extensions: { has: () => has }, getContext: () => ({ FRAMEBUFFER: 1, FRAMEBUFFER_COMPLETE: 2, checkFramebufferStatus: () => (whole ? 2 : 3) }), getRenderTarget: () => null, setRenderTarget() {} } }); s.slim(); return s.slim(); };
  assert.deepEqual([ask(false, true), ask(true, false)], [null, null]); assert.deepEqual(ask(true, true), { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type });
});
test('who is in it: the light body, a few layers of hair, a small face; one body waiting and not two; and the other one again for whoever goes back', async () => {
  const [{ Fighter }, { LOOKS }, { Cast }, { Career }] = await Promise.all(['fighter', 'looks', 'cast', 'career'].map(src)), p = new Career(undefined, {}).player(), body = () => { const f = new Fighter(p.id, p.look, { level: 1, hairLayers: 9 }); return [f.body.geometry.attributes.position.count, f.layers, f.skinMat.userData.u.uHead.value.image.width]; };
  LEAST.on = false; const full = body(), light = new Fighter(p.id, p.look, { level: 0, hairLayers: 3 }).body.geometry.attributes.position.count; LEAST.on = true; const least = body(); assert.ok(light < full[0]); assert.deepEqual([least[0], least[1]], [light, 3]); assert.equal(least[2], full[2] / 2, 'half a face');
  const q = { ...p, id: 'metronomo', look: LOOKS.metronomo }; S.choose(0, false, 3); const C = new Cast(S); C.player(p); C.player(q); assert.equal(C.bodies.length, 2); C.player(p); const was = C.A; assert.equal(C.player(p), false, 'the same boxer is the same body'); S.choose(PIC, true, PIC); assert.equal(C.player(p), true, 'the least picture has a body of its own'); assert.notEqual(C.A, was); assert.equal(C.bodies.length <= 2, true); C.player(q); assert.equal(C.bodies.length, 1); S.choose(0, false, 3); assert.equal(C.player(q), true, 'and who goes back finds the other one'); S.choose(PIC, true, PIC);
});
test('the pictures of his face taken with the least picture are good only for as long as it lasts', async () => {
  const { keep, kept, shoot } = await src('portrait'), { Career } = await src('career'), p = new Career(undefined, {}).player(), most = (on) => { LEAST.on = on; const put = held.rb.set; let m = 0; held.rb.set = function (k, v) { m = Math.max(m, v.s); return put.call(this, k, v); }; try { assert.ok(shoot(S.r, p.id, p.look).url, 'no picture'); } finally { delete held.rb.set; } return m; }; assert.deepEqual([most(true), most(false)], [0, 4], 'and they are taken with one sample for each point');
  LEAST.on = false; keep('x', { url: 'data:1', poster: 'p' }); assert.deepEqual(kept('x'), { url: 'data:1', poster: 'p' }); assert.ok(![...box.values()].some((v) => v.includes('light')), 'nobody else finds a word more'); LEAST.on = true; assert.ok(kept('x'), 'a good one is good for everybody'); keep('x', { url: 'data:2' }); assert.equal(kept('x').url, 'data:2'); LEAST.on = false; assert.equal(kept('x'), null); LEAST.on = true; box.clear();
});

const career = () => JSON.parse(readFileSync(new URL('../store/career.json', import.meta.url), 'utf8'));
test('the choice in the save: whoever has not made it finds nothing new, and a game of before reads «Leggera»', () => {
  for (const q of [0, 1, 2]) { const s = repair({ ...career(), set: { ...career().set, quality: q } }); assert.equal(pictureOf(s.set), q); assert.ok(!('least' in s.set)); choosePicture(s.set, q); assert.ok(!('least' in s.set)); }
  const s = repair(career()); choosePicture(s.set, 3); assert.deepEqual([s.set.quality, s.set.least, pictureOf(s.set)], [1, true, 3]); const t = repair(JSON.parse(JSON.stringify(s))); assert.equal(pictureOf(t.set), 3, 'it is there again the next time'); choosePicture(t.set, 0); assert.deepEqual([pictureOf(t.set), 'least' in t.set], [0, false]);
  for (const least of [1, 'true', null, {}]) assert.equal(pictureOf(repair({ ...career(), set: { ...career().set, quality: 1, least } }).set), 1, 'only the word that this game writes'); for (const quality of [0, 2, 3]) assert.ok(!('least' in repair({ ...career(), set: { ...career().set, quality, least: true } }).set), 'only beside «Leggera»');
  // The game of before the wallet opens it, throws away what it does not know and saves: the copy beside it gives it back, unless he has chosen another picture over there.
  const old = (set) => { const c = JSON.parse(JSON.stringify(s)), { least, ...known } = c.set; return { ...c, v: 2, set: { ...known, ...set } }; }; assert.equal(pictureOf(repair(whole(old({}), s)).set), 3); for (const q of [0, 2]) assert.equal(pictureOf(repair(whole(old({ quality: q }), s)).set), q); assert.equal(isSave('ultimo-gong'), true);
});
test('the options: four pictures from the one left to the game to the richest, each with its number, and the one that is on is said', async () => {
  const { Ui } = await src('ui'), page = (set) => { const U = Object.assign(Object.create(Ui.prototype), { app: { input: {}, home: {}, host: { privacy: {} }, heat: null, career: { s: { set: { rate: 1, music: 1, sfx: 1, amb: 1, ...set } } } }, set(h) { this.html = h; } }); U.options(); return [...U.html.matchAll(/<button[^>]*data-a="set:quality"[^>]*>[^<]*/g)].map((m) => [/data-v="(\d)"/.exec(m[0])[1], />([^<]*)$/.exec(m[0])[1], /aria-pressed="(\w+)"/.exec(m[0])[1]]); };
  const row = (on) => [['0', 'Auto'], ['3', 'Minima'], ['1', 'Leggera'], ['2', 'Alta']].map(([v, l]) => [v, l, String(v === on)]); for (const [set, on] of [[{ quality: 0 }, '0'], [{ quality: 1 }, '1'], [{ quality: 2 }, '2'], [{ quality: 1, least: true }, '3']]) assert.deepEqual(page(set), row(on));
});
test('what is said of it: in the figures of the last fight, in the report, and what to do when a phone is late even so', () => {
  const pulse = { n: 900, fps: 40, low: 20, hz: 60, tier: 0, pic: PIC, w: 390, h: 844, ow: 390, oh: 844, scale: 1, auto: true, rate: 0, aim: 60, dpr: 3, late: 0.4, jolts: 0, stops: 0, worst: 60, mid: 25, p95: 40, p99: 50, gap: 16.7, work: { mid: 4, p95: 6, late: -1 }, page: { mid: 3, p95: 4, late: -1 }, beats: [0.5, 0.4, 0.1, 0], by: {}, pace: { tried: 0, undone: 0, evens: 0, verdict: '', even: false, hold: 0, trial: false, light: 0, hot: 0, first: 0 } }, env = { version: '1', device: 'Android', os: '', where: 'browser', screen: [390, 844], dpr: 3, gpu: '', ctrl: 0, pad: '', quality: 3, rate: 0, hz: 60, aim: 60, pic: PIC };
  const least = T.diag.text(pulse, env), tier0 = T.diag.text({ ...pulse, pic: 0 }, { ...env, quality: 0, pic: 0 }), hand = T.diag.text({ ...pulse, pic: 0, auto: false }, { ...env, quality: 1, pic: 0 }); assert.ok(least.includes('Grafica minima; scala') && !/Dettaglio \d su 4/.test(least), least); assert.match(tier0, /Dettaglio 1 su 4, regolato da solo; scala/); assert.match(hand, /Dettaglio 1 su 4, scelto a mano; scala/);
  assert.ok(/scegli Grafica: Minima\./.test(tier0) && !/scegli Grafica/.test(least), 'nobody is sent where he is already'); assert.match(T.options.pulse(pulse), /Grafica minima, scena di/); assert.match(T.options.pulse({ ...pulse, pic: 2, tier: 2 }), /Dettaglio 3 su 4, scena di/);
});
