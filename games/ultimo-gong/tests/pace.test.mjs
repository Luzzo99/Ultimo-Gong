// The pace of the pictures against simulated devices: so many ms of work for a picture, a screen that shows one every `sync` ms.
// Run: node --test tests/pace.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { repair } from '../web/src/career.js';
import { CHOICES, Pacer, rateOf, snap, pace } from '../web/src/pacer.js';

const RATIO = [1.0, 1.3, 1.7, 2.2];
/** A device: fixed work, work for each point drawn, and what the richer tiers add. */
const phone = (fixed, px, extra = 0.5) => (tier, scale, heat = 1) => (fixed + px * (RATIO[tier] * scale) ** 2 + extra * tier) * heat;
const FAST = phone(3, 1.4), MID = phone(4, 2.9), SLOW = phone(5, 6), WEAK = phone(8, 13), DEAD = phone(40, 20);

/** Minutes of play. The next beat with a picture comes when the work is done, as browsers do. o.sync may change in time, o.heat too. */
function play(dev, o = {}) {
  const { sec = 300, tier = 2, auto = true, quiet = () => true, heat = () => 1, sync = () => 1000 / 60, coarse = false, top = 3, scale = 1, memo = null, kind = '', work = null } = o;
  const P = o.pacer || new Pacer(RATIO, { tier, auto, top, scale, memo }); if (o.floor) { P.floor = o.floor; P.scale = Math.max(P.scale, P.lowest); } if (kind) P.scene(kind);
  const L = { P, changes: [], frames: 0, late: 0, shown: [], dts: [], empty: 0, below: 0, gaps: [] }, full = P.load;
  let now = 1000, last = null;
  while (now < sec * 1000 + 1000) {
    const s = sync(now), at = coarse ? Math.round(now) : now;
    if (P.tick(at, true)) { if (P.probe || P.rested && P.div === 1) L.empty++; now += s; continue; }
    if (last !== null) {
      const ms = at - last, what = P.step(ms, quiet(now), work ? work(now) : -1);
      L.frames++; if (ms > P.gap * 1.5) L.late++; L.dts.push(P.smooth(ms)); L.gaps.push([now, ms]); if (P.load < full - 1e-3) L.below += ms;
      if (what) L.changes.push({ t: (now - 1000) / 1000, what, tier: P.tier, scale: +P.scale.toFixed(2), div: P.div });
    }
    last = at; L.shown.push(now);
    now += Math.max(1, Math.ceil(dev(P.tier, P.scale, heat(now), now) / s - 1e-6)) * s;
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
  const all = L.changes.filter((c, i) => i && (c.tier > L.changes[i - 1].tier || (c.tier === L.changes[i - 1].tier && c.scale > L.changes[i - 1].scale))), ups = all.filter((c) => c.t > 30);
  // once, in the first seconds, the full picture comes back to show that it was the picture: it is late again and goes straight down to where the pace was right
  const check = all.filter((c) => c.t <= 30); assert.equal(check.length, 1); assert.equal(check[0].scale, 1); const back = L.changes[L.changes.indexOf(check[0]) + 1]; assert.ok(back.t - check[0].t < 1.2 && fits(SLOW, back), `down again after ${(back.t - check[0].t).toFixed(1)} s`);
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

test('a 120 Hz screen for whoever asks for every picture: all of them at once, and a lighter picture if that is the price', () => {
  // A device that holds 120 at the top: the same picture as ever, and all the pictures from the first second.
  const A = play(phone(2, 0.9), { sync: () => 1000 / 120, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 2 }) }); assert.equal(A.P.div, 1); assert.equal(A.P.tier, 3); assert.equal(A.P.scale, 1);
  const first = A.shown.slice(20, 80).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(first.every((d) => Math.abs(d - 1000 / 120) < 0.01), 'from the start');
  // One that holds sixty at the top (11.3 ms) and 120 only with fewer points: it gives up points, never the pace.
  const B = play(FAST, { sync: () => 1000 / 120, sec: 600, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 2 }) }), P = B.P; assert.equal(P.div, 1, 'never one picture every two');
  assert.ok(fits(FAST, P, 1, 1000 / 120), `it holds 120 at tier ${P.tier}, scale ${P.scale}`); assert.ok(P.tier < 3 || P.scale < 1, 'with a lighter picture');
  const late = B.shown.slice(-1200).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1).filter((d) => d > 1000 / 120 + 0.01).length; assert.ok(late < 12, `${late} late pictures in the last ten seconds`);
  // Sixty, always: not even a device that could do more goes beyond.
  const C = play(phone(2, 0.9), { sync: () => 1000 / 120, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 1 }) }); assert.equal(C.P.div, 2); assert.equal(C.P.tier, 3); assert.equal(C.P.scale, 1);
  // The choice may change while playing, and on a screen of sixty it changes nothing.
  const D = new Pacer(RATIO, { sync: 1000 / 120 }); assert.equal(D.div, 2); D.prefer(2); assert.equal(D.div, 1); D.prefer(1); assert.equal(D.div, 2); D.prefer(0); assert.equal(D.div, 2);
  for (const r of [0, 1, 2]) assert.equal(new Pacer(RATIO, { rate: r }).div, 1);
  // One that cannot hold 120 even with the lightest picture, and holds sixty with the best: it tries, gives up, and ends on even sixtieths with the whole picture.
  const F = play(phone(9, 0.8), { sync: () => 1000 / 120, sec: 900, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 2 }) }); assert.equal(F.P.div, 2); assert.equal(F.P.tier, 3); assert.equal(F.P.scale, 1);
  assert.equal(F.after(300).length, 0, 'nothing moves after the first minutes'); const even = F.shown.slice(-600).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(even.every((d) => Math.abs(d - 1000 / 60) < 0.01), 'even sixtieths at the end');
  // The same with a picture chosen by hand: the picture stays as chosen, the pace becomes sixty.
  const H = play(FAST, { sync: () => 1000 / 120, sec: 300, tier: 3, auto: false, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 2, tier: 3, auto: false }) }); assert.equal(H.P.tier, 3); assert.equal(H.P.scale, 1); assert.equal(H.P.div, 2);
  // A weak device ends where it would have without the choice: sixty, the lightest tier, with the points it holds; the tier never swings.
  const E = play(WEAK, { sync: () => 1000 / 120, sec: 300, pacer: new Pacer(RATIO, { sync: 1000 / 120, rate: 2 }) }); assert.equal(E.P.tier, 0); assert.equal(E.P.div, 2); assert.ok(fits(WEAK, E.P), 'it holds sixty');
  assert.equal(E.after(10).filter((c) => c.what === 'tier').length, 0, 'the tier stays'); assert.ok(E.after(60).length <= 8, `${E.after(60).length} small tries in four minutes`);
});

test('thirty pictures a second, for whoever wants to spare the battery: even on every screen, with the picture at its best, and never by itself', () => {
  for (const hz of [60, 90, 120, 144, 240]) {
    const L = play(FAST, { sync: () => 1000 / hz, sec: 600, pacer: new Pacer(RATIO, { sync: 1000 / hz, rate: 0.5 }) }), P = L.P, gaps = L.shown.slice(20).map((t, i, a) => (i ? t - a[i - 1] : 0)).slice(1); assert.ok(Math.abs(1000 / P.gap - 30) < 2, `${hz} Hz: ${1000 / P.gap}`);
    assert.ok(gaps.every((d) => Math.abs(d - P.gap) < 0.01), `${hz} Hz: all alike, for ten minutes`); assert.equal(P.tier, 3); assert.equal(P.scale, 1); assert.equal(P.even, false, 'a choice, not a rescue'); assert.equal(P.sync, 1000 / hz, 'the pace of the screen is still known');
  }
  const S = play(SLOW, { sec: 300, pacer: new Pacer(RATIO, { rate: 0.5 }) }); assert.ok(fits(SLOW, S.P, 1, 1000 / 30)); assert.ok(S.P.load > play(SLOW, { sec: 300 }).P.load, 'with twice the time a slow phone shows a richer picture'); const low = new Pacer(RATIO, { sync: 1000 / 30, rate: 0.5 }); assert.equal(low.div, 1);
  const P = new Pacer(RATIO, {}); assert.equal(P.div, 1); P.prefer(0.5); assert.equal(P.div, 2); P.prefer(0); assert.equal(P.div, 1); assert.deepEqual(CHOICES, [0, 0.5, 1, 2]); // what a save holds: a number between 0 and 2, and the ones of before mean what they meant
  assert.deepEqual([0, 0.5, 1, 2, 'x', undefined, 0.45, 9].map(rateOf), [0, 0.5, 1, 2, 0, 0, 0.5, 2]); assert.equal(repair({ v: 2, id: 'p_nino', name: 'x', set: { rate: 0.5 } }).set.rate, 0.5, 'the choice comes back the next time');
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

// ---- a lighter picture has to earn its place ------------------------------------------------------------------------------------
/** Devices that are late whatever they draw (something else keeps them busy: the system, a recording, heat): a picture in four, and nearly one in two. */
const STUCK = (tier, scale, heat, now) => (Math.floor(now / 50) % 5 < 2 ? 21 : 13) * heat, BUSY = (tier, scale, heat, now) => (Math.floor(now / 50) % 5 < 3 ? 21 : 13) * heat;

test('a phone that is late whatever it draws gets its whole picture back, and keeps it', () => {
  for (const dev of [STUCK, BUSY]) {
    const L = play(dev, { sec: 900, quiet: () => false, pacer: new Pacer(RATIO, { rate: 1 }) }), P = L.P; // sixty asked for: the pace is left alone
    assert.equal(P.tier, 2); assert.equal(P.scale, 1); assert.equal(P.verdict, 'useless'); assert.equal(P.div, 1); assert.equal(P.matters, false);
    const first = L.changes.find((c) => c.scale === 1); assert.ok(first && first.t < 6, `whole again after ${first && first.t} s`);
    assert.equal(L.tiers, 0, 'it was judged with small steps of scale: the tier never moved'); assert.ok(Math.min(...L.changes.map((c) => c.scale)) >= 0.7 - 1e-9);
    assert.ok(P.undone >= 2 && P.undone <= 3, `${P.undone} tries in a quarter of an hour: each one comes twice as late as the one before`);
    assert.ok(L.below / 900000 < 0.02, `${(L.below / 1000).toFixed(0)} s with a lighter picture in a quarter of an hour`);
    // what is kept for tomorrow is the whole picture, not where a try happened to be
    assert.deepEqual(P.kept, {}); P.scene('fight'); const K = play(dev, { sec: 2.2, quiet: () => false, pacer: P }); assert.ok(K.P.load < 1.7, 'in the middle of a try'); assert.deepEqual(K.P.kept.fight, [2, 1]);
  }
});

test('late and nothing to give up: an even pace, and sixty again as soon as the device can', () => {
  const corner = (now) => ((now / 1000) % 120) > 100, heat = (now) => (now < 400000 ? 1 : 0.6); // whatever kept it busy ends after 400 s
  const L = play(BUSY, { sec: 700, quiet: corner, heat }), P = L.P, pace = L.changes.filter((c) => c.what === 'pace');
  assert.ok(pace[0] && pace[0].div === 2 && pace[0].t < 12, `thirty even pictures after ${pace[0] && pace[0].t} s`);
  assert.ok(L.changes.filter((c) => c.t < pace[0].t).at(-1).scale === 1, 'with the whole picture');
  const at = (a, b) => L.gaps.filter(([t]) => t > a * 1000 && t < b * 1000).map(([, ms]) => ms), even = at(15, 95);
  assert.ok(even.length > 2000 && even.every((ms) => Math.abs(ms - 1000 / 30) < 0.01), 'every picture a thirtieth of a second after the one before');
  // at the corner sixty are tried again: too soon the first times; it goes back at once, the picture is not touched, and each try comes later than the one before
  const busy = L.changes.filter((c) => c.t > 12 && c.t < 400); assert.ok(busy.every((c) => c.what === 'pace' && c.tier === 2 && c.scale === 1), 'only the pace moves while it is busy');
  const tries = busy.filter((c) => c.div === 1); assert.ok(tries.length >= 1 && tries.length <= 3, `${tries.length} tries while it is busy`);
  for (const c of tries) { assert.ok(corner(c.t * 1000 + 1000), `tried at ${c.t} s, during a round`); const back = busy[busy.indexOf(c) + 1]; assert.ok(back && back.div === 2 && back.t - c.t < 4, 'and back within seconds'); }
  assert.equal(P.div, 1); assert.equal(P.even, false); assert.ok(P.load >= 1.7 - 1e-9, 'sixty again, and the picture free to grow');
  const end = at(600, 700); assert.ok(end.length > 5500 && end.filter((ms) => Math.abs(ms - 1000 / 60) > 0.01).length < 60, 'sixty again');
  // whoever asked for sixty, or for every picture, is not given thirty; and a picture in four that is late is not enough for it
  for (const rate of [1, 2]) assert.equal(play(BUSY, { sec: 200, quiet: () => false, pacer: new Pacer(RATIO, { rate }) }).changes.filter((c) => c.what === 'pace').length, 0);
  assert.equal(play(STUCK, { sec: 200, quiet: () => false }).changes.filter((c) => c.what === 'pace').length, 0);
});

test('a stumble that passes by itself costs nothing: the whole picture is back during the round', () => {
  const busy = (now) => (now > 50000 && now < 54000 ? 2.2 : 1), FLAT = (tier, scale, heat) => 11 * heat; // four seconds in which every picture is late, whatever is drawn
  const L = play(FLAT, { sec: 200, quiet: () => false, heat: busy }), P = L.P;
  assert.ok(L.changes.length >= 2 && L.changes[0].t > 49, 'the picture gets lighter while it lasts');
  assert.equal(P.tier, 2); assert.equal(P.scale, 1); assert.equal(P.verdict, 'passing'); assert.equal(P.div, 1); assert.ok(P.holdT <= 0);
  assert.ok(L.changes.at(-1).t < 62, `whole again at ${L.changes.at(-1).t} s`); assert.ok(L.below < 12000, `${(L.below / 1000).toFixed(1)} s with a lighter picture`);
  // a short one, of a second: two small steps of scale and back, the tier is not touched
  const S = play(FLAT, { sec: 120, quiet: () => false, heat: (now) => (now > 50000 && now < 51200 ? 2.2 : 1) });
  assert.equal(S.tiers, 0); assert.equal(S.P.scale, 1); assert.equal(S.P.verdict, 'passing'); assert.ok(S.below < 6000, `${(S.below / 1000).toFixed(1)} s`);
});

test('a phone never draws fewer points than its lightest setting', () => {
  const L = play(WEAK, { floor: 1, sec: 40, quiet: () => false }), P = L.P; // 21 ms at the bottom: sixty are out of reach there, but each picture comes in two beats and not three
  assert.equal(P.tier, 0); assert.equal(P.scale, 1); assert.equal(P.lowest, 1); assert.ok(L.changes.every((c) => RATIO[c.tier] * c.scale >= 1 - 1e-9), 'never under one point for each point of the page');
  assert.equal(P.verdict, 'helped'); assert.equal(P.div, 2, 'and thirty even pictures, since sixty are out of reach');
  const Q = new Pacer(RATIO, { tier: 1 }); Q.floor = 1; assert.ok(Math.abs(Q.lowest - 1 / 1.3) < 1e-9); Q.tier = 3; assert.equal(Q.lowest, Q.min); assert.equal(Q.lowestOf(0), 1);
  const B = play(SLOW, { floor: 1 }).P; assert.equal(B.tier, 2); assert.ok(fits(SLOW, B), 'a phone in the middle is not touched by it');
  // a picture kept from the days when the bottom was lower begins at today's bottom
  const O = new Pacer(RATIO, { memo: { fight: [0, 0.7] } }); O.floor = 1; O.scene('fight'); assert.equal(O.tier, 0); assert.equal(O.scale, 1);
});

test('when the game itself fills the beat, no picture is given up for it', () => {
  const L = play(STUCK, { sec: 300, quiet: () => false, work: () => 15, pacer: new Pacer(RATIO, { rate: 1 }) }), P = L.P;
  assert.equal(L.changes.length, 0); assert.equal(P.tier, 2); assert.equal(P.scale, 1); assert.equal(P.tried, 0);
});

test('a lighter picture that had not earned its place is not what the device held', () => {
  const P = new Pacer(RATIO); P.scene('fight'); const L = play(STUCK, { sec: 3, quiet: () => false, pacer: P });
  assert.ok(P.trial && P.load < 1.7 && L.changes.length >= 1, 'on its way down'); assert.equal(P.scene('map'), false); P.scene('fight'); assert.equal(P.tier, 2); assert.equal(P.scale, 1); assert.equal(P.trial, null);
});

test('an even pace under sixty belongs to the scene that needed it, and to the pace left to the game', () => {
  // a screen of 120: one picture every three beats is forty a second, all alike; one every four where forty are too many
  const fast = () => 1000 / 120, often = (ms) => (tier, scale, heat, now) => (Math.floor(now / 50) % 5 < 4 ? ms : 13); // four pictures in five take `ms`, whatever is drawn
  const A = play(often(21), { sec: 60, quiet: () => false, sync: fast, pacer: new Pacer(RATIO, { sync: 1000 / 120 }) });
  assert.equal(A.P.div, 3); assert.equal(A.P.even, true); assert.equal(A.P.scale, 1); assert.equal(A.P.tier, 2);
  const end = A.gaps.filter(([t]) => t > 30000).map(([, ms]) => ms); assert.ok(end.every((ms) => Math.abs(ms - 25) < 0.01), 'forty even pictures a second');
  const B = play(often(29), { sec: 60, quiet: () => false, sync: fast, pacer: new Pacer(RATIO, { sync: 1000 / 120 }) }); assert.equal(B.P.div, 4);
  // another kind of scene begins at sixty at once; back in the one that needed it sixty are tried, and its first seconds of action decide
  const P = new Pacer(RATIO); P.scene('fight'); play(BUSY, { sec: 30, quiet: () => false, pacer: P }); assert.equal(P.div, 2); assert.equal(P.even, true);
  P.scene('gym'); assert.equal(P.div, 1); assert.equal(P.even, false); const G = play(phone(2, 0.9), { sec: 30, pacer: P }); assert.equal(G.P.div, 1); assert.equal(G.changes.filter((c) => c.what === 'pace').length, 0);
  P.scene('fight'); assert.equal(P.div, 1); const walk = play(phone(2, 0.9), { sec: 20, pacer: P }); assert.equal(walk.P.div, 1, 'sixty while they walk to the ring'); // quiet: the proof waits for the bell
  const F = play(BUSY, { sec: 20, quiet: () => false, pacer: P }), back = F.changes.find((c) => c.what === 'pace'); assert.ok(back && back.div === 2 && back.t < 3, `thirty again ${back && back.t} s after the bell`);
  assert.ok(F.changes.every((c) => c.what === 'pace'), 'and nothing else is tried');
  // a device that holds sixty this time keeps them
  const Q = new Pacer(RATIO); Q.scene('fight'); play(BUSY, { sec: 30, quiet: () => false, pacer: Q }); Q.scene('map'); Q.scene('fight');
  const H = play(phone(2, 0.9), { sec: 40, quiet: () => false, pacer: Q }); assert.equal(H.P.div, 1); assert.equal(H.P.even, false); assert.equal(H.changes.filter((c) => c.what === 'pace').length, 0);
  // a picture chosen by hand stays as chosen, and the pace left to the game becomes even all the same
  const M = play(BUSY, { sec: 60, quiet: () => false, pacer: new Pacer(RATIO, { tier: 3, auto: false }) }); assert.equal(M.P.tier, 3); assert.equal(M.P.scale, 1); assert.equal(M.P.div, 2); assert.equal(M.P.even, true);
  assert.ok(M.changes.every((c) => c.what === 'pace'));
});

test('the fluidity report tells what the device did, in plain words, whatever happened', async () => {
  const { T } = await import('../web/src/text.js');
  const env = { version: '24.12.2026 · a1b2c3', device: 'iPhone', ios: true, os: '18.2', where: 'browser', gpu: 'Apple GPU', screen: [393, 852], dpr: 3, hz: 60, aim: 60, rate: 0, quality: 0, ctrl: 0, pad: '', by: 'touch' };
  const part = (fps, work = 2, events = 0, input = 0) => ({ n: 900, fps, work, events, input });
  const base = { fps: 60, low: 58, tier: 2, w: 668, h: 1448, ow: 943, oh: 2045, hz: 60, n: 5400, mid: 16.7, p95: 16.7, p99: 17, worst: 33.3, late: 0.004, jolts: 0, stops: 0, aim: 60, scale: 1, auto: true, rate: 0, dpr: 3,
    work: { mid: 2.1, p95: 3.4, late: -1 }, page: { mid: 1.2, p95: 2.2, late: -1 }, gap: 1000 / 60, beats: [0.996, 0.004, 0], by: { free: part(60), held: part(60, 2.2, 1.1, 0.05), scene: part(60, 1.5) },
    pace: { tried: 0, undone: 0, evens: 0, verdict: '', even: false, hold: 0, trial: false, light: 0, first: 2 } };
  const clean = (s) => { assert.ok(!/undefined|NaN|null|\[object/.test(s), s); assert.ok(!/abbass/i.test(s)); return s; };
  const fine = clean(T.diag.text(base, env)); assert.match(fine, /versione 24\.12\.2026 · a1b2c3/); // which version he is playing: an old copy on a phone explains a lot assert.match(fine, /non è mai stata alleggerita/); assert.match(fine, /Tutto regolare/); assert.match(fine, /60 senza dita sullo schermo, 60 con un dito/); assert.match(fine, /1,1 segnali di tocco per immagine/);
  assert.match(fine, /Lavoro del gioco per ogni immagine[^\n]*2,1 ms di solito, 3,4 ms al 95%, su 16,7 ms/); assert.match(fine, /Lavoro del browser dopo ogni immagine[^\n]*1,2 ms di solito/); assert.ok(!/Passo regolare/.test(fine));
  // the phone of the video: late whatever it draws. The picture was tried lighter once, it was no use, it is whole again; an even thirty since
  const stuck = clean(T.diag.text({ ...base, fps: 30, low: 30, aim: 30, gap: 1000 / 30, mid: 33.3, p95: 33.3, late: 0.02, beats: [0.98, 0.02, 0], work: { mid: 2.4, p95: 4, late: 2.6 }, page: { mid: 3, p95: 9, late: 12.5 }, by: { free: part(31), held: part(30, 2.4, 2.3, 0.1), scene: null },
    pace: { tried: 1, undone: 1, evens: 2, verdict: 'useless', even: true, hold: 120000, trial: false, light: 0.03, first: 2 } }, env));
  assert.match(stuck, /alleggerita per prova una volta; una volta non è servito ed è tornata piena/); assert.match(stuck, /il ritardo non dipende dall’immagine/); assert.match(stuck, /più leggera di quella piena per il 3,0% del tempo/);
  assert.match(stuck, /Passo regolare: ora 30 immagini al secondo, tutte uguali; scelto 2 volte/); assert.match(stuck, /→ Il dispositivo non teneva 60 immagini al secondo e il gioco è passato a 30/); assert.match(stuck, /→ Un’immagine più leggera non ha tolto il ritardo/);
  assert.match(stuck, /2,6 ms in quelle in ritardo/); assert.match(stuck, /12,5 ms in quelle in ritardo/); assert.ok(!/Tutto regolare/.test(stuck)); assert.ok(!/Nelle scene/.test(stuck));
  // a phone on which it was the picture: fewer points, sixty again
  const helped = clean(T.diag.text({ ...base, scale: 0.8, pace: { ...base.pace, tried: 2, verdict: 'helped', light: 0.97 } }, env)); assert.match(helped, /alleggerita per prova 2 volte; ogni volta è servito/); assert.match(helped, /il ritardo dipendeva dall’immagine/); assert.match(helped, /Tutto regolare/);
  // slower with a finger on the glass: said, so that it is told
  const touch = clean(T.diag.text({ ...base, fps: 48, late: 0.2, by: { free: part(60), held: part(41, 2.2, 3.8, 0.4), scene: part(60) } }, env)); assert.match(touch, /Con un dito sullo schermo le immagini arrivano più lente/);
  // the game's own work fills the beat: the processor, not the picture
  const own = clean(T.diag.text({ ...base, fps: 41, late: 0.4, work: { mid: 13, p95: 19, late: 18 } }, env)); assert.match(own, /il limite è il processore, oppure la scheda grafica che lo fa aspettare/);
  // the browser itself, after the game has done: said; and scenes quicker than the action, as in the video
  const after = clean(T.diag.text({ ...base, fps: 42, late: 0.4, page: { mid: 9.5, p95: 14, late: 11 } }, env)); assert.match(after, /Dopo il lavoro del gioco il browser impiega ancora molto/); assert.ok(!/Dopo il lavoro del gioco/.test(fine));
  const scenes = clean(T.diag.text({ ...base, fps: 44, late: 0.35, by: { free: part(41), held: part(40, 2.2, 1.1, 0.05), scene: part(60) } }, env)); assert.match(scenes, /Nelle scene le immagini arrivano più veloci che in azione/); assert.ok(!/Nelle scene le immagini arrivano più veloci/.test(fine) && !/Nelle scene le immagini arrivano più veloci/.test(stuck));
  // chosen by hand, before any fight, and the screens of thirty
  assert.match(clean(T.diag.text({ ...base, auto: false, fps: 40, late: 0.4 }, { ...env, quality: 2 })), /La qualità è scelta a mano/); assert.match(clean(T.diag.text(null, env)), /Nessun incontro misurato/); assert.match(clean(T.diag.text(null, { ...env, hz: 30 })), /Risparmio energetico/);
});
