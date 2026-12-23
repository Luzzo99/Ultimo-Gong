// The card of every boxer: nothing on it is written by hand, and what it says is what the fight does.
// Run: node --test tests/profile.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL, CHALLENGERS, FOES, RIVALS, foe } from '../web/src/roster.js';
import { BODIES } from '../web/src/bodies.js';
import { LOOKS } from '../web/src/looks.js';
import { STYLES } from '../web/src/traits.js';
import { beat, card, homeOf, own, seen, stop, STOPS, stopOpen, TOP } from '../web/src/world.js';
import { playerSpec } from '../web/src/sim.js';
import { arrive, asPlayer, bars, BARS, bomb, CLASSES, classOf, feints, flag, hurt, profile, thinks, worth } from '../web/src/profile.js';
import { T } from '../web/src/text.js';

const R = T.roster, cards = ALL.map((f) => ({ f, p: profile(f), lv: own(f) }));
const share = (f, re) => { const t = f.seqs.flatMap(([w, s]) => s.split(' ').filter((x) => !/^[wW]\d/.test(x)).map((x) => [w, x])); return t.reduce((a, [w, x]) => a + (re.test(x) ? w : 0), 0) / t.reduce((a, [w]) => a + w, 0); };

test('everybody has a card, and every line of it has its words', () => {
  assert.equal(cards.length, 48); assert.equal(new Set(cards.map((c) => c.p.id)).size, 48);
  for (const { f, p } of cards) {
    assert.match(p.cc, /^[A-Z]{2}$/, f.id); assert.equal([...p.flag].length, 2, `${f.id}: a flag is two signs`); assert.ok([...p.flag].every((c) => c.codePointAt(0) >= 0x1f1e6 && c.codePointAt(0) <= 0x1f1ff), f.id); assert.ok(p.nation.length > 2, f.id);
    assert.deepEqual([p.cm, p.kg, p.reach], BODIES[f.id], `${f.id}: the body that was measured`); assert.ok(p.cm > 155 && p.cm < 210 && p.kg > 50 && p.kg < 125 && p.reach > p.cm * 0.93 && p.reach < p.cm * 1.1, `${f.id}: ${p.cm} cm, ${p.kg} kg, ${p.reach} cm`);
    assert.ok(R.classes[p.weight], `${f.id}: ${p.weight}`); assert.ok(STYLES.includes(p.style) && R.styles[p.style] && R.styleSay[p.style], `${f.id}: ${p.style}`); assert.equal(p.south, !!f.south);
    assert.deepEqual(Object.keys(p.bars), BARS); for (const k of BARS) { assert.ok(Number.isInteger(p.bars[k]) && p.bars[k] >= 30 && p.bars[k] <= 99, `${f.id} ${k} ${p.bars[k]}`); assert.ok(R.bars[k]); }
    assert.ok(p.mind.length >= 2, `${f.id}: how he starts and what he does when hurt, at least`); for (const [g, v] of p.mind) assert.ok(R.mind[g] && R.mind[g][v], `${f.id}: no words for ${g} ${v}`);
    assert.match(f.record, /^\d+-\d+(-\d+)?$/, f.id); assert.ok(f.from.length > 3 && f.sig.name, f.id);
  }
  assert.equal(flag('it'), '🇮🇹'); assert.equal(flag('NZ'), '🇳🇿'); assert.equal(R.kg(72.3), '72,3 kg');
  assert.ok(new Set(cards.map((c) => c.p.cc)).size >= 25, 'a roster from all over the world'); assert.equal(cards.filter((c) => c.p.cc === 'IT').length, 8, 'and eight from Italy');
  for (const g of Object.keys(R.mind)) for (const v of Object.keys(R.mind[g])) assert.ok(v === 'none' || cards.some((c) => c.p.mind.some((x) => x[0] === g && x[1] === v)), `somebody thinks ${g} ${v}`);
  assert.ok(!/abbass/i.test(JSON.stringify(R) + JSON.stringify(T.free)));
});

test('weights: eight classes, and the champions of five of them weigh what their belt says', () => {
  assert.deepEqual(CLASSES.map((c) => c[1]), [...CLASSES.map((c) => c[1])].sort((a, b) => a - b)); assert.equal(classOf(57.2), 'piuma'); assert.equal(classOf(57.3), 'leggeri'); assert.equal(classOf(90.7), 'cruiser'); assert.equal(classOf(90.8), 'massimi'); assert.equal(classOf(140), 'massimi');
  const champs = CHALLENGERS.filter((f) => f.champ); assert.equal(champs.length, 5);
  for (const f of champs) assert.equal(profile(f).weight, f.champ, `${f.id} holds the belt of the ${f.champ} and weighs ${BODIES[f.id][1]} kg`);
  assert.equal(new Set(cards.map((c) => c.p.weight)).size, 8, 'somebody in every class');
  const kg = cards.map((c) => c.p.kg); assert.ok(Math.min(...kg) < 58 && Math.max(...kg) > 110);
  // the scale and the tape agree with what is seen in the ring: who fights taller is taller
  for (const a of cards) for (const b of cards) if (a.f.size > b.f.size + 0.02) assert.ok(a.p.cm > b.p.cm, `${a.f.id} fights taller than ${b.f.id}`);
});

test('worth follows the road: from the first of the harbour to the champion of champions', () => {
  const road = [...cards].sort((a, b) => a.lv - b.lv); assert.equal(road[0].f.id, 'bullone'); assert.equal(road.at(-1).f.id, 'baobab'); assert.equal(road[0].p.worth, 50); assert.equal(road.at(-1).p.worth, 95); assert.equal(road.at(-1).lv, TOP);
  for (let i = 1; i < road.length; i++) assert.ok(road[i].p.worth >= road[i - 1].p.worth);
  for (const { f, p } of cards) { assert.equal(p.worth, worth(f)); const mid = BARS.reduce((a, k) => a + p.bars[k], 0) / 4; assert.ok(Math.abs(mid - p.worth) < 12, `${f.id}: bars around ${mid.toFixed(0)}, worth ${p.worth}`); }
});

test('the bars are made of the numbers of the fight', () => {
  const gru = foe('gru'), twice = { ...gru, power: gru.power * 2 }, slow = { ...gru, tell: gru.tell * 2 };
  assert.ok(Math.abs(hurt(twice) / hurt(gru) - 2) < 1e-9 && Math.abs(bomb(twice) / bomb(gru) - 2) < 1e-9, 'twice the arm, twice the harm'); assert.ok(Math.abs(arrive(slow) / arrive(gru) - 2) < 1e-9);
  assert.ok(bomb(gru) > hurt(gru) * 1.5, 'a signature is worse than a habit'); for (const f of ALL) assert.ok(Number.isFinite(hurt(f) + bomb(f) + arrive(f)) && bomb(f) >= hurt(f), f.id);
  const jab = { ...gru, seqs: [[1, 'L']] }, hook = { ...gru, seqs: [[1, 'HR']] }, body = { ...gru, seqs: [[1, 'BR']] }, fake = { ...gru, seqs: [[1, '~L HR']] };
  assert.ok(hurt(hook) > hurt(body) && hurt(body) > hurt(jab), 'a hook, then one to the body, then a jab'); assert.equal(hurt(fake), hurt(hook), 'a feint hurts nobody'); assert.equal(feints(fake), 0.5); assert.equal(feints(gru), 0);
  assert.ok(arrive(jab) < arrive(hook), 'and a jab is there first');
  // Between two who are met at the same point of the road, the higher bar is the higher number.
  let n = 0;
  for (const a of cards) for (const b of cards) {
    if (a === b || Math.abs(a.lv - b.lv) > 0.6) continue;
    if (a.p.bars.power >= b.p.bars.power + 8) { n++; assert.ok(hurt(a.f) > hurt(b.f) || bomb(a.f) > bomb(b.f), `${a.f.id} hits harder than ${b.f.id}`); }
    if (a.p.bars.speed >= b.p.bars.speed + 8) { n++; assert.ok(arrive(a.f) < arrive(b.f) || a.f.feet.pace > b.f.feet.pace, `${a.f.id} is quicker than ${b.f.id}`); }
    if (a.p.bars.stamina >= b.p.bars.stamina + 8) { n++; assert.ok(a.f.hp > b.f.hp || a.f.chin > b.f.chin, `${a.f.id} lasts longer than ${b.f.id}`); }
    if (a.p.bars.skill >= b.p.bars.skill + 8) { n++; assert.ok(a.f.guard.react > b.f.guard.react || a.f.guard.counter > b.f.guard.counter || a.f.guard.slip > b.f.guard.slip, `${a.f.id} knows more than ${b.f.id}`); }
  }
  assert.ok(n > 150, `${n} pairs compared`);
  for (const k of BARS) { const l = cards.map((c) => c.p.bars[k] - c.p.worth); assert.ok(Math.max(...l) >= 9 && Math.min(...l) <= -9, `${k}: somebody stands out, somebody lacks it`); }
  assert.deepEqual(bars(gru), profile(gru).bars);
});

/** What each style promises, in the numbers the fight uses. d: each bar less the boxer's worth, which is what is normal where he is met. */
const RULES = {
  picchiatore: (f, d) => Math.max(d.power, d.stamina) >= Math.max(d.speed, d.skill) - 2 && Math.min(d.speed, d.skill) < 0, // arm and body before legs and head
  incassatore: (f, d) => d.stamina >= 2 && d.speed <= -5, // slow, and hard to put down
  demolitore: (f) => share(f, /B/) >= 0.3 && f.feet.press >= 0.85, // comes forward and goes to the body
  incalzatore: (f, d) => f.feet.press >= 0.75 && (f.gap[0] + f.gap[1]) / 2 <= 900 && d.power < 0, // many punches rather than heavy ones, and never far
  velocista: (f, d) => d.speed >= 5 && d.speed === Math.max(...Object.values(d)), // speed is what he has most of
  stilista: (f, d) => f.feet.range >= 1.58 && f.feet.press <= 0.35 && share(f, /^~?[LR]\*?$/) >= 0.5 && Math.max(d.speed, d.skill) >= -2, // from far, with straight punches
  incontrista: (f, d) => d.skill >= 0 && f.guard.counter >= 0.28, // answers what he makes you miss
  illusionista: (f, d) => feints(f) >= 0.1 && d.skill > 0, // punches that do not start
  completo: (f, d) => Math.max(...Object.values(d)) - Math.min(...Object.values(d)) <= 15 && Math.min(...Object.values(d)) >= -10, // nothing missing
};
test('a style is a promise that the numbers keep', () => {
  assert.deepEqual(Object.keys(RULES).sort(), [...STYLES].sort());
  for (const { f, p } of cards) { const d = Object.fromEntries(BARS.map((k) => [k, p.bars[k] - p.worth])); assert.ok(RULES[f.style](f, d), `${f.id} is called ${f.style}: ${BARS.map((k) => `${k} ${p.bars[k]}`).join(', ')} around ${p.worth}`); }
  for (const s of STYLES) assert.ok(cards.filter((c) => c.f.style === s).length >= 3, `at least three of the ${s} kind`);
  assert.equal(new Set(CHALLENGERS.filter((f) => f.champ).map((f) => f.style)).size, 5, 'five champions, five ways of boxing');
  for (const z of ['italia', 'europa', 'messico', 'usa', 'medio', 'asia', 'resto']) { const l = ALL.filter((f) => (f.zone || 'italia') === z); assert.ok(new Set(l.map((f) => f.style)).size >= 3, `${z}: ${l.map((f) => f.style)}`); }
  assert.ok(new Set(ALL.filter((f) => (f.zone || 'italia') === 'italia').map((f) => f.style)).size >= 7, 'and almost all of them at home');
});

test('what he thinks is on the card as the brain has it', () => {
  for (const f of ALL) { const l = thinks(f), M = f.mind || {};
    assert.deepEqual(l[0], ['start', M.start || 'none']); assert.deepEqual(l[1], ['hurt', M.hurt || 'none']); assert.equal(l.filter((x) => x[0] === 'reads').length, (M.reads || []).length);
    assert.equal(l.some((x) => x[0] === 'kill'), !!M.kill); assert.equal(l.some((x) => x[0] === 'ropes'), !!M.ropes); assert.equal(l.some((x) => x[0] === 'lead'), !!M.lead); assert.equal(l.some((x) => x[0] === 'trail'), !!M.trail); }
  // the further along the road, the more there is to say
  const lines = (l) => l.reduce((a, f) => a + thinks(f).length, 0) / l.length, road = [...ALL].sort((a, b) => own(a) - own(b)); assert.ok(lines(road.slice(-12)) > lines(road.slice(0, 12)) + 1.5);
});

test('a boxer of the roster in the player’s hands', () => {
  for (const f of ALL) { const p = asPlayer(f), S = playerSpec(p.stats, p.perks);
    assert.equal(p.id, f.id); assert.equal(p.look, LOOKS[f.id]); assert.equal(p.south, !!f.south); assert.equal(p.style, f.id); assert.equal(p.name.split(' ')[0].replace(/\u00a0/g, ' '), f.nick, 'the scoreboard shows the first word: all of his ring name');
    for (const k of ['power', 'speed', 'wind', 'chin']) assert.ok(p.stats[k] >= 0 && p.stats[k] <= 10, `${f.id} ${k} ${p.stats[k]}`); assert.ok(p.perks.guard >= 0 && p.perks.guard <= 11);
    assert.ok(S.hp >= 100 && S.hp <= 170 && S.power >= 1 && S.power <= 1.701 && S.stamina >= 100 && S.stamina <= 180, f.id); }
  const sum = (f) => Object.values(asPlayer(f).stats).reduce((a, b) => a + b, 0), road = [...ALL].sort((a, b) => own(a) - own(b));
  assert.ok(sum(road[0]) < 6 && sum(road.at(-1)) > 32, 'the first of the harbour is a beginner, the last a champion'); assert.ok(asPlayer(foe('fulmine')).stats.speed > asPlayer(foe('cemento')).stats.speed + 3);
});

test('who is a shadow, who has a name, who can be met again', () => {
  const empty = { beaten: [], won: [] }; assert.deepEqual(ALL.filter((f) => seen(empty, f.id)).map((f) => f.id), ['bullone']); assert.equal(ALL.filter((f) => beat(empty, f.id)).length, 0);
  const s = { beaten: ['bullone', 'metronomo', 'gru'], won: ['it-roma'] };
  assert.deepEqual(ALL.filter((f) => beat(s, f.id)).map((f) => f.id), ['bullone', 'metronomo', 'gru', 'sampietrino']); assert.ok(seen(s, 'volpe') && seen(s, 'mistral') && !seen(s, 'tamburo') && !seen(s, 'scirocco') && !seen(s, 'nessuno'));
  for (const f of ALL) assert.ok(!beat(s, f.id) || seen(s, f.id));
  // a tournament won is everybody in it beaten
  const cup = { beaten: FOES.slice(0, 5).map((f) => f.id), won: ['eu-bout', 'eu-cup'] }; for (const [id] of stop('eu-cup').field) assert.ok(beat(cup, id), id);
  // the whole road: everybody seen, everybody beaten
  const all = { beaten: FOES.map((f) => f.id), won: STOPS.filter((p) => p.lv !== undefined).map((p) => p.id) }; for (const f of ALL) assert.ok(beat(all, f.id) && seen(all, f.id), f.id);
  for (const p of STOPS) if (stopOpen(s, p) && p.foe) assert.ok(seen(s, p.foe), p.id);
  for (const f of ALL) { const h = homeOf(f); assert.ok(h.arena && h.song, f.id); } assert.equal(homeOf(foe('gru')).arena, 'porto'); assert.equal(homeOf(foe('baobab')).arena, card(stop('mo-massimi')).arena); assert.equal(homeOf(foe('scogliera')).arena, 'resto');
  assert.equal(RIVALS.length + FOES.length + CHALLENGERS.length, ALL.length);
});
