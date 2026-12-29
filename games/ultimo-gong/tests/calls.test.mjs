// The calls of the special moves: when one starts it is heard which of the five families it is of, and the call is over before the blow lands. One table for the call and for the blow; who asks for them, how loud, for how long; and whether the five can be told apart
// out of the speaker of a phone, which gives nothing under 300 Hz. What is here is what can be measured: whether they are beautiful is for an ear. How they are played (from one side to the other, in the time that there is) is in sound.test.mjs. Run: node --test tests/calls.test.mjs
import './three.mjs';
import { ALL, calls, game, heard, thrown } from './asked.mjs';
import { apart, cook, lufs, phone, print, strokes } from './ear.mjs';
import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { moveCall, moveSound } = await import('../web/src/app-ring.js'), { recipes } = await import('../web/src/audio.js'), { familyOf } = await import('../web/src/signs.js'), { FINISHERS, MOVES } = await import('../web/src/specials.js'), { delta, fighter, hearsay, mirrorEvent, snapshot } = await import('../web/src/net.js'), { DT, Match, rng } = await import('../web/src/sim.js'), { NetMatch } = await import('../web/src/netmatch.js'), { T: TEXT } = await import('../web/src/text.js'), { scrapper, table } = await import('./duel.mjs');
const FAMILIES = ['straight', 'hook', 'upper', 'body', 'blows'], ENDS = Object.keys(FINISHERS), LIST = recipes(), src = (f) => fs.readFileSync(new URL(`../web/src/${f}`, import.meta.url), 'utf8'), dB = (k) => 20 * Math.log10(k);
/** Every sound as the game makes it: all of them, in its order, because what is made after a sound that throws the dice gets other numbers. */
const MADE = {}; for (const j of LIST) (MADE[j.name] ||= []).push(cook(j));
const call = (k) => MADE[`call_${k}`][0];
/** How much quicker than it was made each of them goes at the most: with the quickest boxer that there can be, whose counter comes from the dodge that suits it (throwPunch in sim.js). */
const QUICK = Object.fromEntries(FAMILIES.map((k) => [k, Math.max(...ALL.filter((id) => familyOf(id) === k).map((id) => call(k).a.length / call(k).sr / (((MOVES[id].blows?.[0] || MOVES[id]).hit * 0.88) / 1.4 - 0.01)))]));

/** How loud something that has been asked for is, as it comes out of the game: what has a side is shared between the two ears, what has none is whole in each. Of a sound that is there more than once, the softest and the loudest. The hall, that is the same for all, is left out. */
const strong = ([n, { v = 1, r = 1, pan }]) => MADE[n].map((o) => lufs({ a: o.a, sr: o.sr * r }) + dB(v) + (pan ? 0 : dB(Math.SQRT2))), sum = (l) => 10 * Math.log10(l.reduce((s, x) => s + 10 ** (x / 10), 0));

test('every special move and every finishing one has a call, that of its family; the five families have five; the call and the blow are read in one table, and the family in one place', () => {
  const known = new Set(LIST.map((j) => j.name)), of = {}; assert.equal(ALL.length, 17); assert.ok(ENDS.length >= 9);
  for (const id of [...ALL, ...ENDS]) { const [n, how] = moveCall(id), k = familyOf(id); assert.ok(FAMILIES.includes(k), `${id}: ${k}`); assert.ok(known.has(n) && known.has(moveSound(id)[0]), id); assert.ok(how.pan > 0, `${id}: the side of the hand`); assert.equal((of[k] ||= n), n, id); }
  assert.deepEqual(Object.keys(of).sort(), [...FAMILIES].sort()); assert.equal(new Set(Object.values(of)).size, 5, 'no two of them share it'); assert.deepEqual(LIST.filter((j) => j.name.startsWith('call_')).map((j) => j.name).sort(), Object.values(of).sort(), 'and none is made for nobody');
  const ring = src('app-ring.js'); assert.equal(ring.match(/familyOf\(/g).length, 1); assert.equal(ring.match(/FAMILY\[/g).length, 1); for (const f of ['main.js', 'lobby.js']) assert.doesNotMatch(src(f), /familyOf|'call_/, `${f} asks the table`);
});

test('it is heard when the move starts, once for a series too, in the place of the sound that all of them had; the same for the same family whoever throws it, and his is lower and from the other side', () => {
  for (const id of ALL) {
    const ev = thrown(id), n = ev.filter((e) => e.ev === 'punch' && e.move === id), mine = heard(ev), his = heard(ev, mirrorEvent), [a, ...more] = calls(mine), [b, ...again] = calls(his); assert.equal(n.length, MOVES[id].blows?.length || 1, id); assert.ok(a && b, id); assert.deepEqual([more.length, again.length], [0, 0], `${id}: once`);
    assert.equal(a[0], `call_${familyOf(id)}`); assert.equal(b[0], a[0]); assert.ok(a[2] === ev.find((e) => e.ev === 'punch'), `${id}: with the first of its blows, when it starts`); assert.ok(![...mine, ...his].some(([x]) => x === 'power'), id);
    for (const [, q] of [a, b]) { assert.ok(!q.at, `${id}: at once`); assert.ok(q.room > 0 && q.room <= 0.3, `${id}: the hall is around it as it is around a blow, ${q.room}`); }
    assert.ok(b[1].v < a[1].v && b[1].v > a[1].v / 2, `${id}: ${b[1].v} of ${a[1].v}`); assert.equal(Math.sign(a[1].pan), a[2].side === 'L' ? -1 : 1, `${id}: the side of the hand`); assert.equal(b[1].pan, -a[1].pan, 'he stands in front'); if (familyOf(id) === 'hook') assert.equal(a[1].to, -a[1].pan, 'a hook goes round'); else assert.equal(a[1].to, a[1].pan, id);
    for (const l of [ev, thrown(id, { speed: 1.4 })]) { const e = l.find((x) => x.ev === 'punch'), hit = l.find((x) => x.ev === 'hit'); const [c] = calls(heard(l)); assert.ok(c[1].in > e.hit - 0.02 && c[1].in <= hit.t - e.t + 1e-9, `${id}: it is given ${c[1].in} s, and the blow lands after ${hit.t - e.t}`); }
  }
  const G = game(); for (const type of ['straight', 'hook', 'upper', 'body']) for (const who of ['p', 'f']) G.does({ ev: 'punch', who, type, side: 'L', hit: 0.2 }); assert.deepEqual(calls(G.log), [], 'an ordinary punch says nothing');
  const air = (e) => heard([{ ev: 'punch', type: 'hook', side: 'L', hit: 0.26, ...e }]).find(([n]) => n === 'whoosh')[1].v; for (const who of ['p', 'f']) { assert.equal(air({ who, move: 'banderuola' }), air({ who }) / 2, 'the air of the arm, that all punches have, steps back while the call says which one this is'); assert.equal(air({ who, move: 'grandine', i: 1 }), air({ who }), 'the other blows of a series have nothing to say over it'); }
});

test('when it lands it has the place and the hall that every other blow has, and it is as loud as when it had none; whatever comes from the other boxer comes from the other side, as he stands in front', () => {
  for (const id of ALL) for (const [turn, by] of [[(e) => e, 'p'], [mirrorEvent, 'f']]) {
    const log = heard(thrown(id), turn).filter((x) => x[2].ev === 'hit' && x[2].move), [crash, blow] = log, e = crash[2], [n, how] = moveSound(id); assert.deepEqual(log.map(([k]) => k), ['crush', n], id); assert.equal(e.by, by);
    const [[, plain]] = heard([{ ...e, move: undefined }]); assert.ok(plain.pan && plain.room); for (const [k, q] of log) assert.deepEqual([q.pan, q.room], [plain.pan, plain.room], `${id}, ${by}, ${k}: where a blow of that hand is, and as much of the hall`);
    const was = sum([['crush', { v: 0.6, r: 1.15 }], [n, { v: n === 'body' ? 0.9 : 0.6, r: how.r }]].map((x) => Math.max(...strong(x)))), now = sum(log.map((x) => Math.max(...strong(x)))); assert.ok(Math.abs(now - was) < 0.5, `${id}: ${now.toFixed(2)} dB, and before it had a place ${was.toFixed(2)}`);
  }
  // The air of the arm, the blow that lands, the one that the gloves stop, one of a finishing move: all from the side of the hand, that for whoever stands in front is the other one.
  for (const by of ['p', 'f']) for (const side of ['L', 'R']) for (const type of ['straight', 'hook', 'upper', 'body']) { const e = { type, side, body: type === 'body' }, at = { ...e, who: by === 'p' ? 'f' : 'p', by }, want = (side === 'L') === (by === 'p') ? -1 : 1;
    for (const x of [{ ev: 'punch', ...e, who: by, hit: 0.2 }, { ev: 'hit', ...at, power: 0.6 }, { ...at, ev: 'block', by: undefined, power: 6 }, { ev: 'hit', ...at, move: 'gong', beat: 1, power: 0.72 }]) { const [[n, q]] = heard([x]); assert.ok(['whoosh', 'block', 'heavy', 'hook', 'upper', 'body'].includes(n)); assert.equal(Math.sign(q.pan), want, `${n}: the ${side === 'L' ? 'left' : 'right'} hand of ${by === 'p' ? 'mine' : 'his'}`); } }
});

test('in a live fight each of the two phones hears it: the one who throws it as his own, the other one as a warning', () => {
  for (const id of ALL) { const ev = thrown(id), at = calls(heard(ev, hearsay)), there = calls(heard(ev, (e) => hearsay(mirrorEvent(e)))); assert.deepEqual([at.length, there.length], [1, 1], id); assert.equal(at[0][0], there[0][0]); assert.ok(at[0][1].v > there[0][1].v); assert.ok(at[0][1].in > 0 && at[0][1].in === there[0][1].in, `${id}: the other phone knows how long there is`); }
});

test('in the gym too: a round of sparring says it as a fight does, and so does the lesson where Ada teaches the special move, with the air of the arm at half as well; nobody else in the gym does', () => {
  for (const id of ALL) for (const turn of [(e) => e, mirrorEvent]) { const ev = thrown(id).map(turn).filter((e) => e.ev === 'punch'), k = `call_${familyOf(id)}`, R = game(); for (const e of ev) R.trains(e, true); assert.deepEqual(calls(R.log).map(([n]) => n), [k], `${id}, sparring`);
    const L = game(); for (const e of ev) L.trains(e, false); const [c, ...more] = calls(L.log), [f] = calls(heard(ev)); assert.equal(more.length, 0, `${id}, the lesson: once`); assert.deepEqual([c[0], c[1]], [k, f[1]], `${id}: as in a fight`); const air = L.log.filter(([n]) => n === 'whoosh').map((x) => x[1].v), full = ev[0].who === 'p' ? 0.22 : 0.28; assert.deepEqual(air, ev.map((e) => (e.i ? full : full / 2)), id); }
  for (const ring of [true, false]) { const G = game(); for (const type of ['straight', 'hook', 'upper', 'body']) G.trains({ ev: 'punch', who: 'p', type, side: 'L', hit: 0.2 }, ring); G.trains({ ev: 'dodge', who: 'p', move: 'side' }, ring); assert.deepEqual(calls(G.log), []); }
});

/** A minute live, on a line that takes its time, with an opening every second and nobody who gets too tired: what the server has made begin, and of each of the two phones what it asks to hear, what is felt and what is written. again: beginnings that a phone has had more than once. */
const live = (delay, jitter, seed, stall) => {
  const T = table({ delay, jitter, seed, stall }), a = T.phone(0); T.run(0.5); const b = T.phone(1); T.run(1.5, null, () => T.room.state === 'playing'); const M = T.room.match, truth = [], emit = M.emit.bind(M), r = rng(seed), mv = [ALL.filter((_, i) => i % 2 === 0), ALL.filter((_, i) => i % 2)], bots = [scrapper(seed), scrapper(seed + 9)], next = [0, 0], had = [[], []]; let turn = 0, open = 0;
  M.emit = (ev, d) => { truth.push({ ev, ...d }); return emit(ev, d); }; for (const P of [a, b]) { const m = P.match, was = m.emit.bind(m); m.emit = (ev, d) => { if (!m.replay && d.who === 'p' && /punch|special|finisher|dodge/.test(ev)) had[P.i].push(`${ev}${d.n}/${d.i || 0}/${d.move || ''}`); return was(ev, d); }; }
  const learn = () => { for (const [m, x, y] of [[M, ...mv], [a.match, ...mv], [b.match, mv[1], mv[0]]]) { m.p.moves = x; m.f.moves = y; m.p.finish = m.f.finish = 'gong'; } };
  T.run(60, (P) => { learn(); if (P.i === 0 && M.phase === 'fight') { for (const x of [M.p, M.f]) { x.hp = Math.max(x.hp, x.max * 0.6); x.cap = x.max; x.st = Math.max(x.st, x.stMax * 0.7); } if (T.now > open) { open = T.now + 500 + r() * 500; const x = turn++ % 2 ? M.f : M.p; x.grit = Math.max(x.grit, 80); if (r() < 0.75) M.ready(x, 1.2, 1, ['slip', 'side', 'back', 'step', 'parry', 'pivot', 'sway'][Math.floor(r() * 7)], r() < 0.5 ? 1 : -1); else { x.run = 3; x.counter = 0; } } } const m = P.match; if (m.phase === 'fight' && T.now > next[P.i]) { next[P.i] = T.now + 260 + r() * 300; if (m.what(m.p) || m.series(m.p)) m.special(); else bots[P.i](P, T); } }, () => M.phase === 'over'); T.run(1.5);
  return { truth, phones: [[a, 'p'], [b, 'f']].map(([P, who]) => { const G = game(); for (const e of P.events) if (/punch|special|finisher|dodge|tapped|unsaid/.test(e.ev)) G.does(e); return { who, log: G.log, felt: G.felt, again: had[P.i].length - new Set(had[P.i]).size }; }) };
};
let lived = null, stood = null; const evenings = () => (lived ||= [live(60, 40, 2), live(90, 60, 8), live(40, 20, 11)]), all = () => [...evenings(), (stood ||= live(40, 20, 4, [2500, 500]))]; // the last on a line that stands still for half a second every now and then
const big = (e) => e.ev === 'finisher' || e.ev === 'special' || (e.ev === 'punch' && !!e.move && !e.i);
/** How much of a sound has been heard before it was let down, from 0 to 1: because the move does not begin, or is another one. (The next special move lets down the call of this one too, if it is still heard: that is of every fight.) */
const share = (x) => { const [n, { at = 0, in: most = 9, r = 1 }, e] = x, o = MADE[n][0]; return x.off && (x.off.ev === 'unsaid' || x.off.n === e.n) ? Math.min(1, Math.max(0, (x.off.at - e.at - at * 1000) / (Math.min(most, o.a.length / o.sr / r) * 1000))) : 1; };
/** What has been told, order by order. */
const by = (l, key) => { const out = {}; for (const x of l) (out[key(x)] ||= []).push(x); return out; };

test('live, on a line that takes its time: each special move that the server has made begin is called on both phones, in its own family, and once; so is the big sound of a finishing move and of the signature punch', () => {
  let begun = 0, mended = 0; for (const { truth, phones } of all()) for (const { who, log } of phones) {
    const mine = by(calls(log).filter((x) => x[2].who === 'p'), (x) => x[2].n), power = by(log.filter(([n, , e]) => n === 'power' && e.who === 'p'), (x) => x[2].n); for (const [n, , e] of calls(log)) assert.equal(n, `call_${familyOf(e.move)}`);
    for (const e of truth) if (e.who === who && big(e)) { begun++; if (e.move) { const l = mine[e.n] || [], whole = l.filter((x) => share(x) === 1).map((x) => x[2].move); assert.deepEqual([whole.at(-1), l.at(-1)?.[2].move, new Set(whole).size], [e.move, e.move, whole.length], `order ${e.n}: ${whole}: in the end the right one, to its end, and each once`); mended += l.length > 1; } if (!(e.ev === 'punch')) assert.equal(power[e.n].filter((x) => share(x) === 1).length, 1, `order ${e.n}: the big sound`); }
    const his = truth.filter((e) => e.who !== who && e.move && big(e)).map((e) => e.move); assert.deepEqual(calls(log).filter((x) => x[2].who === 'f').map((x) => x[2].move), his, 'and those of the other one as they come');
  } assert.ok(begun > 120 && mended > 0, `begun ${begun}, of which some that had been taken back or were another one ${mended}`);
});

test('live, what the server puts back and lets begin again is heard, felt and written once: the air of the arm, the dodge, the hand that shakes, the words', () => {
  let again = 0, orders = 0; for (const { truth, phones } of all()) for (const { who, log, felt, again: more } of phones) {
    again += more; const own = (l) => l.filter((x) => x[2].who === 'p' && x[2].n !== undefined), air = by(own(log).filter(([n]) => n === 'whoosh'), (x) => `${x[2].n}/${x[2].i || 0}${x[2].move || ''}`), way = by(own(log).filter(([n]) => n === 'swish'), (x) => x[2].n);
    for (const [k, l] of Object.entries(air)) assert.ok(l.filter((x) => share(x) > 0.3).length <= 1, `order ${k}: the air ${l.length} times`); for (const [k, l] of Object.entries(way)) assert.equal(l.length, 1, `order ${k}: the dodge ${l.length} times`);
    for (const e of truth) if (e.who === who) { if (e.ev === 'punch') { orders++; assert.equal(air[`${e.n}/${e.i || 0}${e.move || ''}`]?.filter((x) => share(x) === 1).length, 1, `order ${e.n}/${e.i || 0}: the air of the arm`); } if (e.ev === 'dodge') { orders++; assert.equal(way[e.n]?.length, 1); } }
    for (const [k, l] of Object.entries(by(own(felt), (x) => `${x[0]} ${x[2].ev} ${x[2].n}`))) assert.equal(l.length, 1, `${k}: ${l.length} times`); for (const e of truth) if (e.who === who && big(e)) assert.ok(own(felt).some((x) => x[0] === 'buzz' && x[2].n === e.n), `order ${e.n} is felt`);
  } assert.ok(orders > 300 && again > 20, `${orders} orders, ${again} begun again: what this looks at does happen`);
});

test('live, a special move that the server does not make begin is not called to the end: as soon as the rules say that it will not, its call is let down, and so is the big sound; one that begins all the same is called again, and that is rare', () => {
  const said = [], loud = []; let begun = 0, more = 0; for (const { truth, phones } of evenings()) for (const { who, log } of phones) {
    const yes = new Set(truth.filter((e) => e.who === who && big(e)).map((e) => e.n)), own = by(log.filter((x) => x[2].who === 'p' && big(x[2]) && /^(call_|power)/.test(x[0])), (x) => `${x[2].n} ${x[0] === 'power'}`);
    for (const l of Object.values(own)) { const last = share(l.at(-1)); if (!yes.has(l[0][2].n)) (l[0][0] === 'power' ? loud : said).push(last); else { begun++; if (l.some((x) => x.off?.ev === 'unsaid' && share(x) < 1)) { more++; assert.equal(last, 1); } } }
  } const cut = said.filter((x) => x < 0.95).length, show = (l) => l.map((x) => x.toFixed(2)).join(' '); assert.ok(said.length > 25 && loud.length > 5, `${said.length} calls, ${loud.length} big sounds`);
  assert.ok(cut > said.length * 0.7, `${cut} of ${said.length} let down while they are heard: ${show(said)}`); assert.ok(loud.every((x) => x < 0.5), `the big sound: ${show(loud)}`); assert.ok(more < begun * 0.03, `${more} of ${begun} called again`);
});

/** One phone in a live fight, and a server that says what it is told to say. says(ack, events, state): a message, with the fight as it is there unless state is null; told: what comes out for the game, [event/order], in its order; G: the game that hears it. */
const phoneOf = () => {
  const me = fighter('p_nino'), size = { p: me.size, f: me.size }, M = new Match({ player: me.spec, rival: me, playerSouth: me.south, size, seed: 1 }), m = new NetMatch({ me, them: me, seat: 'p', send() {} }), G = game(); let was = null; M.start(); M.stand(1.24); M.step();
  const says = (ack, ev = [], { full = false, state = true } = {}) => { const now = snapshot(M); m.receive({ ...(state && { s: delta(full ? null : was, now), full }), ack, ev }); was = now; }; says(0, [], { full: true }); m.drain();
  return { M, m, G, says, opens: (x) => { x.p.grit = 80; x.ready(x.p, 1.2, 1, 'slip', 1); }, runs: (sec) => { for (let i = 0; i < sec / DT; i++) { M.step(); m.step(); } }, told: () => m.drain().filter((e) => e.who === 'p' && /punch|dodge|special|finisher|unsaid/.test(e.ev)).map((e) => { G.does(e); return `${e.ev} ${e.n}`; }) };
};

test('live, what is let down is what belongs to that order, and never the move that comes after it; each beginning is told once and in the order in which it has happened', () => {
  const begun = (n, move = 'risacca') => ({ ev: 'punch', who: 'p', n, move, type: 'hook', side: 'L', hit: 0.2 }), off = (G, n) => G.log.filter((x) => x[2].n === n && x[2].ev !== 'unsaid').map((x) => !!x.off);
  // Pressed twice. The first one is refused; the second, that this phone could not foresee, begins, and both things come in the same message.
  { const { m, G, says, opens, told } = phoneOf(); opens(m); m.special(); m.step(); assert.deepEqual(told(), ['punch 1']); says(2, [begun(2)]); assert.deepEqual(told(), ['unsaid 1', 'punch 2']); assert.ok(off(G, 1).every(Boolean) && off(G, 1).length > 1, 'the first is let down'); assert.ok(off(G, 2).length > 1 && !off(G, 2).some(Boolean), 'and nothing of the second'); }
  { const G = game(); for (const n of [5, 7]) G.does(begun(n)); G.does({ ev: 'unsaid', who: 'p', n: 5 }); assert.ok(!off(G, 7).some(Boolean), 'a word about an older one touches nothing of the newer'); }
  // It is put back, and it begins after all: it is said again, to the end, and felt once. If a line that was still has given both words at once, between one picture and the next, nothing has happened.
  for (const once of [false, true]) { const { m, G, says, opens, told } = phoneOf(); opens(m); m.special(); m.step(); assert.deepEqual(told(), ['punch 1']); const e = G.log[0][2]; says(1); if (!once) assert.deepEqual(told(), ['unsaid 1']); says(1, [begun(1, e.move)], { state: false }); assert.deepEqual(told(), once ? [] : ['punch 1']); assert.deepEqual(calls(G.log).map((x) => !!x.off), once ? [false] : [true, false]); assert.equal(G.felt.filter(([k]) => k === 'buzz').length, 1); }
  // By then the blow has landed here and its call is over, also when the clock of the fight has been set back: it is not taken back, and it is not said a second time.
  { const { M, m, says, opens, told } = phoneOf(); opens(m); m.special(); for (let i = 0; i < 60; i++) m.step(); const [e] = m.drain(); assert.equal(e.n, 1); opens(M); says(0); assert.ok(m.ticks < 40); M.p.grit = 0; says(1); assert.deepEqual(told(), []); says(1, [begun(1, e.move)], { state: false }); assert.deepEqual(told(), []); }
  // Nothing has come from the server for a while, and the next one starts here: of the one before nobody has said that it does not begin. Unless the server had put it back, and it was still waiting for its turn.
  { const { m, G, opens, runs, told } = phoneOf(); opens(m); m.special(); runs(0.6); opens(m); m.special(); runs(0.1); assert.deepEqual(told(), ['punch 1', 'punch 2']); assert.ok(!G.log.some((x) => x.off?.ev === 'unsaid')); }
  { const { M, m, says, opens, runs, told } = phoneOf(); opens(m); m.special(); m.step(); assert.deepEqual(told(), ['punch 1']); opens(M); M.p.stun = 0.15; M.ask({ k: 'special', n: 1 }); says(1); assert.deepEqual(told(), [], 'it will begin when he has come to himself'); m.special(); runs(0.3); assert.deepEqual(told(), ['unsaid 1', 'punch 2'], 'the second has taken its place'); }
  // A dodge that turns out to be another one, because meanwhile he is walking, is the same swish.
  { const { m, G, told } = phoneOf(); m.emit('dodge', { who: 'p', n: 1, move: 'side', dir: 1 }); m.emit('dodge', { who: 'p', n: 1, move: 'pivot', dir: 1 }); assert.deepEqual(told(), ['dodge 1']); assert.equal(G.log.filter(([n]) => n === 'swish').length, 1); }
  // After another line has taken the place of the one that has fallen, what was on its way on that one is not waited for: the next move begins once, and not at every message.
  { const { M, m, says, opens, runs, told } = phoneOf(); for (let i = 0; i < 80; i++) m.step(); m.punch('straight', 'L'); m.step(); m.drain(); says(0, [], { full: true }); assert.equal(m.sent.length, 0); m.rtt = 0.1; opens(M); says(0); opens(m); m.special(); m.step(); const n = m.n; assert.deepEqual(told(), [`punch ${n}`]); for (let i = 0; i < 4; i++) { runs(0.01); says(0); m.p.grit = M.p.grit; } assert.deepEqual(told(), []); }
});

test('live, a special move that turns out to be of another kind says its own words, with the tap that it asks for; and the hand feels it once', () => {
  const words = (G) => G.felt.filter(([k]) => k === 'word').map(([, t]) => t), hands = (G) => G.felt.filter(([k]) => k === 'buzz').length;
  for (const [late, says1] of [[{ ev: 'special', who: 'p', n: 1, hit: 1.05 }, TEXT.special], [{ ev: 'finisher', who: 'p', n: 1, move: 'gong' }, TEXT.finishers.gong.name]]) { const { m, G, says, opens, told } = phoneOf(); opens(m); m.special(); m.step(); assert.deepEqual(told(), ['punch 1']); assert.deepEqual(words(G), []); says(1, [late], { state: false }); assert.deepEqual(told(), [`${late.ev} 1`]); assert.deepEqual([words(G), hands(G)], [[says1], 1]); assert.ok(calls(G.log)[0].off, 'and the call of the other one is let down'); }
  const { m, G, told } = phoneOf(); m.emit('special', { who: 'p', n: 1, hit: 1.05 }); m.shown.clear(); m.emit('special', { who: 'p', n: 1, hit: 1.05 }); assert.deepEqual(told(), ['special 1', 'special 1']); assert.deepEqual([words(G), hands(G)], [[TEXT.special], 1], 'taken back and said again: written and felt once');
});

test('a finishing move keeps the sound that it had, and softly under it the call of its last blow; the signature punch only its own', () => {
  for (const id of ENDS) { const ev = thrown(id), start = ev.find((e) => e.ev === 'finisher'); assert.ok(start, id); for (const turn of [(e) => e, mirrorEvent]) { const log = heard(ev, turn).filter((x) => x[2].ev === 'finisher'), [p, c, ...more] = log; assert.deepEqual([p[0], p[1].v, more.length], ['power', 0.8, 0], id); assert.equal(c[0], `call_${FINISHERS[id].beats.at(-1).type}`, id); assert.ok(Math.max(...strong(c)) < Math.min(...strong(p)) - 6, `${id}: ${strong(c)} under ${strong(p)}`); assert.equal(calls(heard(ev, turn)).length, 1, `${id}: once`); } }
  const G = game(); G.does({ ev: 'special', who: 'p', hit: 1.05 }); assert.deepEqual(G.log.map(([n]) => n), ['power']); assert.match(src('lobby.js'), /this\.hear\('power', 0\.4, 1\); this\.hear\(moveCall\(id\)\[0\], 0\.13, 1\)/, 'on the shelf of the shop it is heard as in the ring');
});

test('the five are as loud as one another, never louder than the sound that was there, and always well under the blow that comes', () => {
  const was = (v) => Math.max(...strong(['power', { v, r: 1.5 }])); for (const [who, turn, top] of [['mine', (e) => e, was(0.42)], ['his', mirrorEvent, was(0.3)]]) {
    const at = {}, low = {}; for (const id of ALL) { const log = heard(thrown(id), turn), [c] = calls(log), k = familyOf(id), first = log.find((x) => x[2].ev === 'hit')?.[2], blow = log.filter((x) => x[2] === first); assert.ok(blow.length, `${id} lands`); at[k] = Math.max(...strong(c)); const b = sum(blow.map((x) => Math.min(...strong(x)))); assert.ok(b > at[k] + 4, `${id}, ${who}: the blow ${b.toFixed(1)} dB, the call ${at[k].toFixed(1)}`); if (!MOVES[id].blows) assert.ok(b > at[k] + 9, `${id}, ${who}: ${b.toFixed(1)} and ${at[k].toFixed(1)}`); low[k] = Math.max(...strong([c[0], { ...c[1], r: QUICK[k] }])); }
    for (const [l, what] of [[Object.values(at), 'as they are'], [Object.values(low), 'when he is as quick as anybody can be']]) assert.ok(l.length === 5 && Math.max(...l) - Math.min(...l) < 2, `${who}, ${what}: ${l.map((x) => x.toFixed(1))}`); assert.ok(Math.max(...Object.values(at)) < top, `${who}: ${JSON.stringify(at)}, and before ${top.toFixed(1)}`);
  }
  const small = FAMILIES.map((k) => lufs(phone(call(k)))); assert.ok(Math.max(...small) - Math.min(...small) < 2, `on a phone: ${small.map((x) => x.toFixed(1))}`); for (const [i, k] of FAMILIES.entries()) assert.ok(lufs(call(k)) - small[i] < 0.5, `${k}: a phone takes nothing away from it`);
});

/** Where its energy is from a to b of its length, in octaves over 300 Hz: from what print() holds of it, that is six bands of a phone. */
const MIDS = [300, 550, 900, 1500, 2500, 4200, 8000].slice(0, 6).map((x, i) => Math.log2(Math.sqrt(x * [550, 900, 1500, 2500, 4200, 8000][i]) / 300)), where = (k, a, b) => { const o = call(k), n = Math.floor(o.a.length / o.sr / 0.012); let s = 0, m = 0; for (const row of SEEN[k].slice(Math.round(a * n), Math.round(b * n))) row.slice(2).forEach((x, i) => { const w = 10 ** (x / 10); s += w * MIDS[i]; m += w; }); return s / m; };
const SEEN = Object.fromEntries(FAMILIES.map((k) => [k, print(phone(call(k)))]));
test('out of the speaker of a phone the five are farther from one another than a hook that lands is from an uppercut, and each moves in its own way', () => {
  const blow = (k) => MADE[k].map((o) => print(phone(o))), all = blow('hook').flatMap((x) => blow('upper').map((y) => apart(x, y))), least = all.reduce((s, x) => s + x, 0) / all.length; assert.ok(least > 6 && least < 10, `${least}`);
  for (const [i, a] of FAMILIES.entries()) for (const b of FAMILIES.slice(i + 1)) { const d = apart(SEEN[a], SEEN[b]); assert.ok(d > least + 2, `${a} and ${b}: ${d.toFixed(1)} dB, the two blows ${least.toFixed(1)}`); }
  const fast = Object.fromEntries(FAMILIES.map((k) => [k, print(phone({ a: call(k).a, sr: call(k).sr * QUICK[k] }))])); for (const [i, a] of FAMILIES.entries()) for (const b of FAMILIES.slice(i + 1)) { const d = apart(fast[a], fast[b]); assert.ok(d > least + 2, `${a} and ${b}, thrown by the quickest: ${d.toFixed(1)} dB`); }
  const hits = Object.fromEntries(FAMILIES.map((k) => [k, strokes(phone(call(k)))])), n = FAMILIES.map((k) => hits[k].length), gaps = hits.blows.slice(1).map((x, i) => x - hits.blows[i]); assert.deepEqual(n, [1, 1, 1, 1, 5], 'how many times it is struck'); gaps.slice(1).forEach((g, i) => assert.ok(g < gaps[i], `the series: each sooner than the one before: ${gaps.map((x) => x.toFixed(3))}`));
  const way = (k) => [where(k, 0, 0.25), where(k, 0.375, 0.625), where(k, 0.75, 1)], [s0, s1, s2] = way('straight'), [h0, h1, h2] = way('hook'), [u0, u1, u2] = way('upper'), [b0, b1, b2] = way('body'), whole = FAMILIES.map((k) => where(k, 0, 1));
  assert.ok(u1 > u0 + 0.4 && u2 > u1 + 0.15, `an uppercut climbs: ${[u0, u1, u2].map((x) => x.toFixed(2))}`); assert.ok(b1 < b0 - 0.7 && b2 < b1, `a blow to the body goes down: ${[b0, b1, b2].map((x) => x.toFixed(2))}`); assert.ok(h1 > h0 + 0.7 && h1 > h2 + 0.7, `a hook goes up and comes back: ${[h0, h1, h2].map((x) => x.toFixed(2))}`); assert.ok(s0 < s1 && s1 < s2 && whole[0] > Math.max(...whole.slice(1)) + 0.7, `a straight is a breath, over all the others: ${whole.map((x) => x.toFixed(2))}`); assert.ok(hits.straight[0] > 0.9 * (call('straight').a.length / call('straight').sr) && hits.body[0] < 0.05, 'one closes on a point, the other begins with it');
});

/** A number for each of the sounds that were there before the calls, all of its samples in it to the thousandth: another processor, or another Node, may change their last digit and no more than that. After an @ the second from which one is let go now, that was cut where it ended: only what comes before is as it was. */
const WERE = 'u_move:c4puvl u_press:mae23r u_tab:geb53g u_open:9qadxd u_back:y299rs u_no:njds9i u_buy:1792g5s u_light:myjkoy u_cut:10ai178 gong:10vipy5@3.2 press:1igk23j stamp:akoy0h@0.3 bell:7k3fum@0.7 whoosh:1xyp5j2 block:hlzxlp ready:1fqqgw5@0.55 n_tam:4ummt9 n_tam2:l6lpg2 n_cuore:upnqzx n_fondo:1dz7nwg n_archi:1k2edlk n_corni:7zu23l n_ottoni:47vzjp n_arco:1o4lw5c n_arco2:josxdh n_salita:1zrfj1 i_tamb:14rrnz1 i_sub:1p7dz5d i_reed:1pcvc3w i_kick:6cqjo0 i_snare:1xwh8nw i_clap:50pf7d i_shake:nm96br i_hat:1epglvq i_ohat:1pbng65 i_stab:ulwasv m69:83jcba m72:rogot1 m76:zwk8k4 m65:ir6zer m62:ybmt6b m64:1w09dyo m68:mwyuv0 m71:13ct6o4 m74:2oqkrn m67:5keq1p m66:1p7kfjb a_voce:44zwec a_foto:cijg7y a_mani:y6hhz7 a_fischio:uud93i jab:13xz4s8 heavy:1tj3nxg body:1e2bfqk hook:1dv19dj upper:sjc930 crush:d80rnh@0.7 swish:k6k0vv parry:1olszfi@0.35 perfect:17zshk2@0.5 thud:1isenoy@0.7 heart:qo473p fiato:1wf2bjo gasp:5fm2zr grunt:1dnc4t step:3fzawy squeak:16fvfoc tock:f3yxkt board:vsmprf tick:1yf8dom coins:mq62wp win:qr3d8l@1.2 lose:xqrhjx@1.3 power:1e8iptz@1.05 tine:1kbxct1@0.8 key:m2mhxt shutter:hpi0bs slam:1llix2u m77:f1drgi m81:b795dh m79:zkarqe m82:4zsdnt m73:l90fjx m70:3m2py0 m75:1wxvxxp m78:1vdkj42 c_murmur:16fjmut c_roar:10xcscb c_ooh:1ix68ve i_voice:1cd9ghc i_taiko:1nj98js i_doum:1l1xcha i_tek:1y4peli i_conga:19e8xqq i_cow:1z0d1if i_horn:1m31lkf a_gabbiano:7dwbh6 a_mare:o39api a_aria:1rb7tja';
test('the sounds that were there before have not changed: the five are made last, with the dice of those that came later', () => {
  const mark = (l, sec = Infinity) => { let h = 0x811c9dc5; for (const o of l) for (const a of [o.a, o.b].filter(Boolean)) for (let i = 0; i < Math.min(a.length, Math.round(sec * o.sr)); i++) h = Math.imul(h ^ (Math.round(a[i] * 1000) & 0xffff), 0x01000193); return (h >>> 0).toString(36); }, was = new Map(WERE.split(' ').map((x) => x.split(':')));
  assert.ok(LIST.slice(-5).every((j) => j.name.startsWith('call_'))); assert.equal(was.size, 99); for (const [n, x] of was) { const [m, sec] = x.split('@'); assert.ok(MADE[n], `${n} is not made any more`); assert.equal(mark(MADE[n], sec && +sec), m, `${n} is another sound now${sec ? `, and before its second ${sec}` : ''}. If that is what was wanted, this is its new number`); }
});
test('they cost little: a fifth of a megabyte, and seconds of sound that can be counted on the fingers of a hand', () => { const l = FAMILIES.map(call), sec = l.reduce((s, o) => s + o.a.length / o.sr, 0), kB = l.reduce((s, o) => s + o.a.length * 4 + (o.b?.length || 0) * 4, 0) / 1000; assert.ok(kB < 300, `${kB} kB`); assert.ok(sec < 1.2, `${sec} s`); });
