// The pace of the pictures against simulated devices: so many ms of work for a picture, a screen that shows one every `sync` ms.
// Run: node --test tests/pace.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pacer, snap, pace } from '../web/src/pacer.js';

const RATIO = [1.0, 1.3, 1.7, 2.2];
/** A device: fixed work, work for each point drawn, and what the richer tiers add. */
const phone = (fixed, px, extra = 0.5) => (tier, scale, heat = 1) => (fixed + px * (RATIO[tier] * scale) ** 2 + extra * tier) * heat;
const FAST = phone(3, 1.4), MID = phone(4, 2.9), SLOW = phone(5, 6), WEAK = phone(8, 13), DEAD = phone(40, 20);

/** Minutes of play. The next beat with a picture comes when the work is done, as browsers do. o.sync may change in time, o.heat too. */
function play(dev, o = {}) {
  const { sec = 300, tier = 2, auto = true, quiet = () => true, heat = () => 1, sync = () => 1000 / 60, coarse = false, top = 3, scale = 1, memo = null, kind = '' } = o;
  const P = o.pacer || new Pacer(RATIO, { tier, auto, top, scale, memo }); if (kind) P.scene(kind);
  const L = { P, changes: [], frames: 0, late: 0, shown: [], dts: [], empty: 0 };
  let now = 1000, last = null;
  while (now < sec * 1000 + 1000) {
    const s = sync(now), at = coarse ? Math.round(now) : now;
    if (P.tick(at, true)) { if (P.probe || P.rested && P.div === 1) L.empty++; now += s; continue; }
    if (last !== null) {
      const ms = at - last, what = P.step(ms, quiet(now));
      L.frames++; if (ms > P.gap * 1.5) L.late++; L.dts.push(P.smooth(ms));
      if (what) L.changes.push({ t: (now - 1000) / 1000, what, tier: P.tier, scale: +P.scale.toFixed(2), div: P.div });
    }
    last = at; L.shown.push(now);
    now += Math.max(1, Math.ceil(dev(P.tier, P.scale, heat(now)) / s - 1e-6)) * s;
  }
  L.after = (t) => L.changes.filter((c) => c.t > t);
  L.tiers = L.changes.filter((c) => c.what === 'tier').length;
  return L;
}
const fits = (dev, P, heat = 1, gap = 1000 / 60) => dev(P.tier, P.scale, heat) <= gap + 1e-6;

test('a fast phone climbs to the best picture and stays there', () => {
  const L = play(FAST), P = L.P;
  assert.equal(P.tier, 3); assert.equal(P.scale, 1); assert.equal(L.tiers, 1, 'one change of tier');
  assert.equal(L.after(30).length, 0, 'nothing moves after the first seconds'); assert.equal(L.late, 0, 'no picture is late'); assert.equal(L.empty, 0, 'no beat is left empty');
});

test('a phone in the middle stops just under what it cannot hold', () => {
  const L = play(MID, { sec: 1800 }), P = L.P; // the top tier at full scale takes 19.5 ms: it holds 91 %
  assert.equal(P.tier, 3); assert.ok(P.scale >= 0.85 && P.scale <= 0.92, `scale ${P.scale}`); assert.ok(fits(MID, P));
  assert.ok(L.late / L.frames < 0.004, `${L.late} late pictures of ${L.frames}`);
  assert.ok(L.after(120).length <= 12, `${L.after(120).length} changes in half an hour`);
});

test('a slow phone gives up points, not the tier, and never swings', () => {
  const L = play(SLOW, { sec: 1800 }), P = L.P; // tier 2 at full scale takes 23 ms
  assert.equal(P.tier, 2); assert.ok(P.scale >= 0.75 && P.scale <= 0.8, `scale ${P.scale}`); assert.ok(fits(SLOW, P));
  assert.equal(L.tiers, 0, 'the tier never changes'); assert.ok(L.late / L.frames < 0.004, `${L.late} late of ${L.frames}`);
  assert.ok(L.changes[0].t < 2, `first step down after ${L.changes[0].t} s`); assert.ok(L.empty <= 8, 'the screen is looked at once');
});

test('a weak phone is on the lightest tier within seconds', () => {
  const L = play(WEAK), P = L.P; // 47 ms at the start: three beats for a picture
  assert.equal(P.tier, 0); assert.ok(fits(WEAK, P), `tier ${P.tier} scale ${P.scale}`);
  const down = L.changes.find((c) => c.tier === 0); assert.ok(down.t < 8, `on the lightest tier after ${down.t} s`);
  assert.ok(L.after(60).length <= 6, `${L.after(60).length} changes after the first minute`);
});

test('a phone that cannot make it rests at the bottom', () => {
  const L = play(DEAD, { sec: 120 }), P = L.P;
  assert.equal(P.tier, 0); assert.equal(P.scale, P.min); assert.ok(L.changes.length <= 4, `${L.changes.length} changes`); assert.equal(L.after(15).length, 0);
});

test('nothing is tried during a round: the picture goes up only when nobody is fighting', () => {
  const corner = (now) => ((now / 1000) % 240) > 180; // three minutes of boxing, one at the corner
  const L = play(SLOW, { sec: 3600, quiet: corner });
  const ups = L.changes.filter((c, i) => i && (c.tier > L.changes[i - 1].tier || (c.tier === L.changes[i - 1].tier && c.scale > L.changes[i - 1].scale)));
  assert.ok(ups.length > 0); for (const c of ups) assert.ok(corner(c.t * 1000 + 1000), `raised at ${c.t} s, during a round`);
  const high = ups.filter((c) => !fits(SLOW, c)); assert.ok(high.length <= 8, `${high.length} tries too high in an hour`);
  const round = L.changes.filter((c) => c.t > 30 && !corner(c.t * 1000 + 1000)); assert.equal(round.length, 0, 'after the first seconds nothing changes during the rounds');
  assert.ok(L.late / L.frames < 0.003, `${L.late} late of ${L.frames}`);
});

test('a phone that gets hot loses points at once and gets them back at the corner', () => {
  const heat = (now) => (now > 100000 && now < 170000 ? 1.8 : 1), corner = (now) => now < 60000 || ((now / 1000) % 240) > 180, L = play(FAST, { sec: 400, heat, quiet: corner });
  const hot = L.changes.filter((c) => c.t > 99 && c.t < 169);
  assert.ok(hot.length >= 1 && hot[0].t < 101.5, `it answers at ${hot[0] && hot[0].t} s`); assert.ok(Math.min(...hot.map((c) => c.scale)) < 1);
  assert.equal(L.P.tier, 3); assert.equal(L.P.scale, 1, 'full picture again'); assert.ok(L.empty <= 8);
  assert.ok(L.late / L.frames < 0.005, `${L.late} late of ${L.frames}`);
});

test('a device that needs half a second for a picture still ends on the lightest one', () => {
  const L = play(phone(400, 200), { sec: 60 }), P = L.P;
  assert.equal(P.tier, 0); assert.equal(P.scale, P.min); assert.ok(L.changes.at(-1).t < 12, `at the bottom after ${L.changes.at(-1).t} s`);
});

test('one long picture changes nothing', () => {
  let n = 0; const hitch = (tier, scale) => (++n % 600 === 0 ? 120 : FAST(tier, scale)), L = play(hitch, { sec: 300 });
  assert.equal(L.P.tier, 3); assert.equal(L.P.scale, 1); assert.equal(L.changes.filter((c) => c.t > 40).length, 0); assert.equal(L.empty, 0);
});

test('power saving: thirty pictures a second are the screen, not the phone', () => {
  const L = play(FAST, { sync: () => 1000 / 30 }), P = L.P;
  assert.equal(P.sync, 1000 / 30); assert.equal(P.tier, 3); assert.equal(P.scale, 1);
  assert.equal(L.changes.filter((c, i) => i && c.scale < L.changes[i - 1].scale).length, 0, 'the picture never gets lighter'); assert.equal(L.empty, 8, 'eight beats are left empty to look at the screen');
  assert.ok(L.shown[40] < 1000 + 2600, 'known within two seconds'); assert.equal(L.after(40).length, 0);
});

test('power saving on a slow phone: it really is too slow, and it goes down', () => {
  const dev = phone(9, 12), L = play(dev, { sync: () => 1000 / 30 }), P = L.P; // 45 ms at full scale
  assert.equal(P.sync, 1000 / 30); assert.ok(fits(dev, P, 1, 1000 / 30), `tier ${P.tier} scale ${P.scale}`); assert.ok(P.load < 1.7);
});

test('power saving begins in the middle of a round: the picture stays whole', () => {
  const sync = (now) => (now < 90000 ? 1000 / 60 : 1000 / 30), L = play(FAST, { sec: 180, sync, quiet: (now) => now < 60000 }), P = L.P;
  assert.equal(P.sync, 1000 / 30); assert.equal(P.tier, 3); assert.equal(P.scale, 1); assert.equal(L.after(60).length, 0); assert.equal(L.empty, 8);
});

test('power saving ends: sixty again within a few pictures', () => {
  const sync = (now) => (now < 60000 ? 1000 / 30 : 1000 / 60), L = play(FAST, { sec: 120, sync }), P = L.P;
  assert.equal(P.sync, 1000 / 60); assert.equal(P.tier, 3); assert.equal(P.scale, 1);
  const i = L.shown.findIndex((t) => t >= 60000), gaps = L.dts.slice(i + 8, i + 40); assert.ok(gaps.every((d) => Math.abs(d - 1000 / 60) < 0.5), 'the game gets sixtieths');
});

test('a 120 Hz screen: sixty even pictures first, all of them once the picture is at its best', () => {
  const L = play(phone(2, 0.9), { sync: () => 1000 / 120 }), P = L.P; // 7.9 ms at the top
  assert.equal(P.sync, 1000 / 120); assert.equal(P.tier, 3); assert.equal(P.scale, 1); assert.equal(P.div, 1);
  const first = L.shown.slice(20, 80).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(first.every((d) => Math.abs(d - 1000 / 60) < 0.01), 'it begins with even sixtieths');
});

test('a 120 Hz screen on a device that holds sixty: no lighter picture, no uneven pace', () => {
  const L = play(FAST, { sync: () => 1000 / 120, sec: 1800 }), P = L.P; // 11.3 ms at the top: never 120
  assert.equal(P.tier, 3); assert.equal(P.scale, 1); assert.equal(P.div, 2);
  const tries = L.shown.filter((t, i, a) => i && t - a[i - 1] < 9).length; assert.ok(tries / L.shown.length < 0.01, `${tries} pictures at 120 in half an hour`);
  assert.equal(L.changes.filter((c, i) => i && c.scale < L.changes[i - 1].scale).length, 0, 'the picture was never made lighter for it');
  const gaps = L.shown.slice(-600).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(gaps.every((d) => Math.abs(d - 1000 / 60) < 0.01), 'even sixtieths at the end');
});

test('240, 144 and 75 Hz screens', () => {
  for (const [hz, div] of [[240, 4], [165, 2], [144, 2], [120, 2], [100, 1], [90, 1], [75, 1], [60, 1], [50, 1], [30, 1]]) { const P = new Pacer(RATIO, { sync: 1000 / hz }); assert.equal(P.div, div, `${hz} Hz`); }
  const L = play(phone(1, 0.3), { sync: () => 1000 / 240, sec: 120 }); assert.equal(L.P.div, 1); assert.equal(L.P.tier, 3);
  const M = play(phone(3, 0.9), { sync: () => 1000 / 240, sec: 300 }); assert.equal(M.P.div, 3, '8.9 ms at the top: 80 of the 240'); assert.equal(M.P.scale, 1); // 4.2 ms beats
});

test('a picture chosen by hand never changes, but the pace is still followed', () => {
  for (const tier of [0, 3]) { const L = play(SLOW, { tier, auto: false, sec: 120 }); assert.equal(L.P.tier, tier); assert.equal(L.P.scale, 1); assert.equal(L.changes.length, 0); }
  const L = play(FAST, { tier: 3, auto: false, sync: () => 1000 / 120, sec: 60 }); assert.equal(L.changes.length, 0);
  const gaps = L.shown.slice(-600).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(gaps.every((d) => Math.abs(d - 1000 / 60) < 0.01), 'even sixtieths');
  const M = play(phone(2, 0.9), { tier: 3, auto: false, sync: () => 1000 / 120, sec: 60 }); assert.equal(M.P.div, 1, 'all the pictures of a fast screen'); assert.equal(M.P.sync, 1000 / 120);
});

test('the game gets even steps from a coarse clock, and never runs fast or slow', () => {
  const L = play(FAST, { sec: 60, coarse: true }), d = L.dts.slice(10);
  assert.ok(d.every((x) => Math.abs(x - 1000 / 60) < 0.12), `steps between ${Math.min(...d).toFixed(2)} and ${Math.max(...d).toFixed(2)} ms`);
  const sum = L.dts.reduce((a, b) => a + b, 0), real = L.shown.at(-1) - L.shown[0]; assert.ok(Math.abs(sum - real) < 3, `${(sum - real).toFixed(2)} ms apart after a minute`);
});

test('a late picture counts for two, a strange gap is taken as it is', () => {
  const P = new Pacer(RATIO); for (let i = 0; i < 30; i++) P.smooth(16.7);
  assert.ok(Math.abs(P.smooth(33.2) - 2000 / 60) < 0.1); assert.equal(P.smooth(25), 25); assert.equal(P.smooth(900), 900); assert.equal(P.smooth(4), 4);
});

test('a screen at an unknown pace: the game still runs at the right speed', () => {
  for (const hz of [55.5, 62, 59.94]) { const P = new Pacer(RATIO); let sum = 0, real = 0; for (let i = 0; i < 6000; i++) { sum += P.smooth(1000 / hz); real += 1000 / hz; } assert.ok(Math.abs(sum - real) < 45, `${hz} Hz: ${(sum - real).toFixed(1)} ms apart`); }
});

test('beats without a picture tell the pace of the screen before the first picture', () => {
  const P = new Pacer(RATIO); let now = 0;
  for (let i = 0; i < 60; i++) { now += i % 7 === 3 ? 100 : Math.round(1000 / 30); P.tick(now, false); } // a loading page: long tasks in between, a clock in whole ms
  assert.equal(P.sync, 1000 / 30); assert.equal(P.scale, 1);
  const Q = new Pacer(RATIO); now = 0; for (let i = 0; i < 40; i++) { now += 1000 / 120; Q.tick(now, false); } assert.equal(Q.sync, 1000 / 120); assert.equal(Q.div, 2);
  const R = new Pacer(RATIO); now = 0; for (let i = 0; i < 200; i++) { now += [16, 17, 17, 130, 48, 17, 16, 250, 33][i % 9]; R.tick(now, false); } assert.equal(R.sync, 1000 / 60, 'a busy page changes nothing');
  assert.equal(pace([16, 17, 17, 16, 17, 17]), 1000 / 60); assert.equal(pace([20, 13, 17, 16, 17, 17]), 1000 / 60); assert.equal(pace([33, 34, 33, 33, 34, 33]), 1000 / 30); assert.equal(pace([8, 8, 9, 8, 9, 8]), 1000 / 120); assert.equal(pace([16, 50, 33, 90, 17, 70]), 0);
});

test('every kind of scene begins from what the device held in the last one like it', () => {
  const heavy = phone(4, 3.4), light = phone(2, 1), P = new Pacer(RATIO); // a fight costs more than the gym
  P.scene('gym'); play(light, { pacer: P, sec: 60 }); assert.equal(P.tier, 3); assert.equal(P.scale, 1);
  assert.equal(P.scene('fight'), true); assert.deepEqual([P.tier, P.scale], [2, 1], 'the first fight ever begins in the middle, as it always did');
  const round = (now) => now < 9000 || ((now / 1000) % 240) > 180, a = play(heavy, { pacer: P, sec: 400, quiet: round }); assert.ok(fits(heavy, P)); assert.equal(P.tier, 3); const held = [P.tier, P.scale];
  assert.equal(P.scene('gym'), false); assert.equal(P.tier, 3); assert.equal(P.scale, 1, 'the gym is whole at once');
  play(light, { pacer: P, sec: 30 }); P.scene('fight'); assert.deepEqual([P.tier, P.scale], held, 'the next fight begins where the last one ended');
  const b = play(heavy, { pacer: P, sec: 30, quiet: () => false }); assert.equal(b.late, 0, 'no late picture in the second fight'); assert.equal(b.changes.length, 0);
  const kept = JSON.parse(JSON.stringify(P.kept)); assert.deepEqual(kept.fight, [held[0], Math.round(held[1] * 100) / 100]); assert.deepEqual(kept.gym, [3, 1]);
  const Q = new Pacer(RATIO, { memo: kept }); Q.scene('gym'); assert.deepEqual([Q.tier, Q.scale], [3, 1], 'the gym of the next day'); Q.scene('fight'); assert.deepEqual([Q.tier, Q.scale], [held[0], Math.round(held[1] * 100) / 100], 'and its first fight');
  const c = play(heavy, { pacer: Q, sec: 40 }); assert.equal(c.late, 0, 'nothing more is tried in the first forty seconds, even with nobody fighting'); assert.equal(c.changes.length, 0);
  const bad = new Pacer(RATIO, { memo: { fight: [9, 'x'], gym: 'no', map: [-4, 0.1] } }); bad.scene('fight'); assert.equal(bad.tier, 3); assert.equal(bad.scale, 1); bad.scene('map'); assert.equal(bad.tier, 0); assert.equal(bad.scale, bad.min); bad.scene('gym');
  const hand = new Pacer(RATIO, { tier: 3, auto: false, memo: kept }); hand.scene('fight'); assert.equal(hand.tier, 3); assert.equal(hand.scale, 1, 'a picture chosen by hand is not touched');
});

test('what is kept for the next day is the most the device held while boxing, not an unlucky moment', () => {
  const dev = phone(4, 2.2), P = new Pacer(RATIO, { memo: { fight: [3, 1] } }); P.scene('fight'); // it holds the top
  play(dev, { pacer: P, sec: 60, quiet: () => false }); assert.deepEqual(P.kept.fight, [3, 1]);
  const busy = play(dev, { pacer: P, sec: 30, quiet: () => false, heat: () => 3 }); assert.ok(P.tier < 3, 'something else keeps the phone busy: the picture goes down'); assert.ok(busy.changes.length > 0);
  assert.deepEqual(P.kept.fight, [3, 1], 'but tomorrow begins from what it can do');
  const weak = new Pacer(RATIO); weak.scene('fight'); play(SLOW, { pacer: weak, sec: 60, quiet: () => false }); assert.equal(weak.kept.fight[0], 2); assert.ok(weak.kept.fight[1] <= 0.8 && fits(SLOW, { tier: 2, scale: weak.kept.fight[1] }), `kept ${weak.kept.fight}`);
  const next = new Pacer(RATIO, { memo: weak.kept }); next.scene('fight'); const d = play(SLOW, { pacer: next, sec: 60, quiet: () => false }); assert.equal(d.late, 0, 'the next day a slow phone begins where it runs well'); assert.equal(d.changes.length, 0);
  const menu = new Pacer(RATIO); menu.scene('gym'); play(FAST, { pacer: menu, sec: 30 }); assert.deepEqual(menu.kept.gym, [3, 1], 'where nobody boxes, the last state is kept');
});
