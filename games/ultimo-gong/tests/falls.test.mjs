// When the game falls on a phone (the card that draws has gone, the page has been closed, nothing moves) the next start is lighter; an end that was no fall changes nothing. The rules, one line for each way of ending, and the memory of a whole browser with its pages. In a real browser: tests/falls.mjs.
// Run: node --test tests/falls.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
import { chosen, fall, Falls, giveBack, held, how, KEY, LEAST, little, mend, plan, proves, Shelf, STEPS, undo } from '../web/src/falls.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, T0 = Date.UTC(2026, 11, 29, 12), NEVER = mend();
const box = (m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } });
/** A browser on a device: what it keeps, its locks, its clock (at), and the pages that are opened in it. */
function browser({ ios = false, version = '1', locks = true, keeps = true } = {}) {
  const B = { ios, version, at: T0, box: new Map(), marks: new Map(), held: new Set(), writes: 0 };
  const line = new Map(), L = { request: (name, f) => { const turn = (line.get(name) || Promise.resolve()).then(() => { B.held.add(name); return Promise.resolve(f()).finally(() => B.held.delete(name)); }); line.set(name, turn); return turn; }, query: async () => ({ held: [...B.held].map((name) => ({ name })), pending: [] }) };
  const shelf = { all: async () => (keeps ? structuredClone(Object.fromEntries(B.marks)) : {}), now(id, m) { if (!keeps) return; B.writes++; if (m) B.marks.set(id, structuredClone(m)); else B.marks.delete(id); }, async set(id, m) { this.now(id, m); } };
  /** The game is opened in a tab. pic: what it draws. */
  B.open = async (tab = new Map(), { said = '', pic = null, q = 0, front = true } = {}) => {
    const t0 = B.at, F = new Falls({ box: () => { if (!keeps) throw new Error('private'); return box(B.box); }, tab: () => box(tab), shelf, locks: () => (locks ? L : undefined), now: () => B.at, clock: () => B.at - t0 + 5000, version: B.version, ios: B.ios, every: 1e9 });
    await F.open(said); let late = false; const drawn = () => pic ?? plan(q, { step: F.step, low: F.s.low }).tier; await F.begin(drawn(), front); F.look = () => [late, drawn()]; clearInterval(F.beat);
    /** So many seconds in a scene that moves, with a mark every five. how late the pictures come: slow. */
    F.play = (kind, sec, slow = false) => { late = slow; F.scene(kind, true); for (let t = 0; t < sec; t += 1) { B.at += SEC; F.tick(250); F.tick(250); F.tick(250); F.tick(250); if ((t + 1) % 5 === 0) F.write(); } return F; };
    F.into = (kind, sec = 3) => { F.scene(kind, false); B.at += sec * SEC; return F; };
    F.on = (kind, sec, slow) => { F.into(kind); return F.play(kind, sec, slow); };
    /** The page is not there any more, and has said nothing. */
    F.die = () => { F.free?.(); F.up = false; B.held.delete(F.id); return F; };
    return F;
  };
  /** Opened, and already at the title. */
  B.play = async (tab, o) => { const F = await B.open(tab, o); B.at += 3 * SEC; F.title(); return F; };
  B.kept = () => JSON.parse(B.box.get(KEY) || '{}'); B.left = () => [...B.marks.keys()].filter((k) => k !== KEY);
  return B;
}
const soon = () => new Promise((ok) => setTimeout(ok, 0));

test('the ends that are falls, and the ones that are not', async () => {
  const same = 'the same tab', other = 'another tab', gone = (B, F, sec = 60) => { F.die(); B.at += sec * SEC; };
  const rows = [
    // what has happened, on an iPhone?, where it is opened again, what happens, why it is a fall ('' it is not)
    ['Android: a fight that has been on for a minute, and then nothing', false, other, (B, F) => gone(B, F.on('fight', 60)), 'gone'],
    ['Android: the same, in the tab of before, an hour later', false, same, (B, F) => gone(B, F.on('fight', 60), 3600), 'gone'],
    ['iPhone: the same: whoever throws it away from the list leaves like this', true, other, (B, F) => gone(B, F.on('fight', 60)), ''],
    ['iPhone: the same, in the tab of before, a minute later', true, same, (B, F) => gone(B, F.on('fight', 60), 61), ''],
    ['iPhone: the page is back by itself, two seconds later', true, same, (B, F) => gone(B, F.on('fight', 60), 2), 'back'],
    ['iPhone: twenty seconds later', true, same, (B, F) => gone(B, F.on('fight', 60), 20), 'back'], ['iPhone: twenty-one', true, same, (B, F) => gone(B, F.on('fight', 60), 21), ''],
    ['iPhone: two seconds later, but in another tab', true, other, (B, F) => gone(B, F.on('fight', 60), 2), ''],
    ['iPhone: while the fight was being put together', true, other, (B, F) => gone(B, F.into('fight')), 'making'], ['iPhone: while the game was being opened', true, other, (B, F) => gone(B, F), 'making', 'start'],
    ['iPhone: a fight that had just appeared', true, other, (B, F) => gone(B, F.on('fight', 15)), 'soon'], ['iPhone: nineteen seconds of it', true, other, (B, F) => { F.on('fight', 19); F.write(); gone(B, F); }, 'soon'], ['iPhone: twenty', true, other, (B, F) => gone(B, F.on('fight', 20)), ''],
    ['iPhone: pictures that came more than twice late', true, other, (B, F) => gone(B, F.on('fight', 60, true)), 'late'],
    ['iPhone: no picture any more for five seconds', true, other, (B, F) => { F.on('fight', 60); B.at += 5 * SEC; F.write(); gone(B, F); }, 'late'],
    ['iPhone: back in the menu after a fight, and thrown away at once', true, other, (B, F) => { F.play('menu', 30); F.on('fight', 60); F.play('menu', 5); gone(B, F); }, ''],
    ['iPhone: the list of the apps was open, in the first seconds of a fight', true, other, (B, F) => { F.on('fight', 5).aside(true); gone(B, F); }, ''], ['Android: the same', false, other, (B, F) => { F.on('fight', 60).aside(true); gone(B, F); }, ''], ['Android: back from the list, and then nothing', false, other, (B, F) => { F.on('fight', 60).aside(true); F.aside(false); gone(B, F); }, 'gone'],
    ['Android: the list, another app, and back into the game without a word from the window', false, other, async (B, F) => { F.on('fight', 60).aside(true); F.bye(); B.at += MIN; await F.again(); clearInterval(F.beat); F.play('fight', 30); gone(B, F); }, 'gone'],
    ['closed', false, other, (B, F) => { F.on('fight', 60).bye(); gone(B, F); }, ''], ['closed while a fight was being put together', true, other, (B, F) => { F.into('fight').bye(); gone(B, F); }, ''], ['opened again by hand, or by a new version', false, same, (B, F) => { F.on('fight', 60).bye(); gone(B, F, 1); }, ''],
    ['behind another app, and stopped by the phone an hour later', false, other, (B, F) => { F.on('fight', 60).bye(); B.at += HOUR; gone(B, F); }, ''],
    ['behind another app, back, and then nothing', false, other, async (B, F) => { F.on('fight', 60).bye(); B.at += HOUR; await F.again(); clearInterval(F.beat); F.play('fight', 30); gone(B, F); }, 'gone'],
  ];
  for (const [name, ios, where, what, why, kind = 'fight'] of rows) {
    const B = browser({ ios }), tab = new Map(), F = await (kind === 'start' ? B.open(tab, { pic: 2 }) : B.play(tab, { pic: 2 })); await what(B, F);
    const G = await B.open(where === same ? tab : new Map()), S = B.kept(); assert.deepEqual([G.step, S.falls?.at(-1)?.why || '', S.falls?.at(-1)?.kind || ''], [why ? 1 : 0, why, why ? kind : ''], name);
    assert.deepEqual(G.words, why ? { undo: true, end: false } : null, name);
    assert.equal((S.mute || []).length, why || S.byes?.some((x) => x.startsWith(F.id)) ? 0 : 1, `${name}: whoever has said nothing is only in the report`);
    G.bye(); B.at += MIN; const again = await B.open(new Map()); assert.equal(again.step, why ? 1 : 0, `${name}: counted once`); assert.equal(B.kept().falls.length, why ? 1 : 0, name);
  }
});
test('the card that draws has gone: a fall if somebody was looking', async () => {
  const B = browser({ ios: true }), F = await B.play(); F.on('fight', 30); assert.equal(F.card(), true); assert.deepEqual(B.left(), [], 'and it is not counted again at the next start'); const G = await B.open(); assert.equal(G.step, 1); assert.deepEqual(B.kept().falls, [{ at: B.at, kind: 'fight', pic: 2, why: 'card' }]);
  { const b = browser(), f = await b.play(); f.on('fight', 30).bye(); assert.equal(f.card(), false, 'in the background'); b.at += HOUR; await f.again(); clearInterval(f.beat); b.at += 2900; assert.equal(f.card(), false, 'in the first moments after coming back'); assert.equal((await b.open()).step, 0); }
  { const b = browser(), f = await b.play(); f.on('fight', 30).bye(); b.at += HOUR; await f.again(); clearInterval(f.beat); b.at += 3100; assert.equal(f.card(), true, 'three seconds later'); }
  { const b = browser(), tab = new Map(); let f = await b.open(tab, { pic: 2 }); b.at += 1500; assert.equal(f.card(), false, 'as soon as it is opened: once it may be the habit of the phone'); f.bye(); b.at += 2000; f = await b.open(tab, { pic: 2 }); b.at += 1500; assert.equal(f.card(), true, 'not twice in a row, or it would start again for ever'); }
  { const b = browser(), f = await b.play(); f.on('fight', 30).aside(true); assert.equal(f.card(), false, 'an advertisement was over the page'); f.aside(false); b.at += 1000; assert.equal(f.card(), false); }
});
test('what the app says: the page has gone while the app was in front', async () => {
  const B = browser({ ios: true }), tab = new Map(), F = await B.play(tab, { pic: 1 }); F.on('gym', 60).die(); B.at += MIN; const G = await B.open(new Map(), { said: 'crash' }); assert.equal(G.step, 2); assert.deepEqual(B.kept().falls.map((x) => [x.why, x.kind, x.pic]), [['app', 'gym', 1]]);
  { const b = browser({ keeps: true }), g = await b.open(new Map(), { said: 'memory' }); assert.deepEqual([g.step, b.kept().falls[0].kind], [1, 'start'], 'without a mark: the word is enough'); }
  { const b = browser(), f = await b.play(); f.on('fight', 30); f.card(); b.at += 3 * SEC; const g = await b.open(new Map(), { said: 'crash' }); assert.deepEqual([g.step, b.kept().falls.length], [1, 1], 'first the card and then the page: one fall'); }
});
test('one step lighter than what was being drawn, and never heavier than before', () => {
  const at = T0, next = (step, pic, more = {}) => fall({ ...NEVER, step, ...more }, { at, kind: 'fight', pic, why: 'late', step }, '1').step;
  assert.deepEqual([3, 2, 1, 0, LEAST].map((pic) => next(0, pic)), [1, 1, 2, 3, 3]); assert.equal(next(1, 1), 2); assert.equal(next(1, 0), 3); assert.equal(next(2, 0), 3); assert.equal(next(3, LEAST), 3); assert.equal(next(2, 3), 2, 'never heavier'); assert.deepEqual([0, 1, 2, 3].map((s) => next(s, undefined)), [1, 2, 3, 3], 'and if nobody knows what it was, the one of that step');
  assert.equal(fall(NEVER, { at, kind: 'fight', pic: LEAST, why: 'card' }, '1').end, true, 'chosen by hand, and even that has fallen'); assert.equal(fall(NEVER, { at, kind: 'fight', pic: 0, why: 'card' }, '1').end, false);
});
test('twice in ten minutes, or again before the title has been seen: the least picture at once', () => {
  const f = (at, pic = 2) => ({ at, kind: 'fight', pic, why: 'gone' }), one = fall(NEVER, f(T0), '1'), seen = { ...one, seen: true };
  assert.equal(fall(seen, f(T0 + 10 * MIN, 1), '1').step, STEPS); assert.equal(fall(seen, f(T0 + 10 * MIN + 1, 1), '1').step, 2); assert.equal(fall(one, f(T0 + 5 * HOUR, 1), '1').step, STEPS, 'the title has not been seen since');
  assert.equal(fall(seen, f(T0 - HOUR, 1), '1').step, 2, 'a clock that has been put back says nothing'); assert.equal(fall({ ...undo(seen) }, f(T0 + 5 * MIN), '1').step, STEPS, 'also when he had put it back as it was'); assert.equal(fall(chosen(seen), f(T0 + 5 * MIN), '1').step, 1, 'not after he has chosen by himself: everything starts again');
});
test('three visits that have held give one step back, one at a time, and only where they prove something', async () => {
  const B = browser(), F = await B.play(new Map(), { pic: 1 }); F.on('fight', 60).die(); B.at += HOUR; const visit = async (what) => { const f = await B.play(); what(f); f.bye(); B.at += HOUR; return f.step; }, full = (f) => f.on('fight', 180);
  assert.deepEqual([await visit(full), await visit(full), await visit((f) => f.on('fight', 179)), await visit((f) => { f.on('gym', 600); f.play('menu', 600); }), await visit(full)], [2, 2, 2, 2, 2]); assert.equal(await visit(full), 1, 'the fourth start after three that held'); assert.deepEqual(B.kept().gave, { s: 1, v: '1' });
  assert.deepEqual([await visit(full), await visit(full), await visit(full)], [1, 1, 0]); const s = B.kept(); assert.equal(s.step, 0); assert.equal((await B.open()).words, null, 'it is not said'); assert.equal(s.falls.length, 1, 'it stays in the report');
});
test('a visit is counted once, a long pause makes another one, and one that ends with a fall is not good', async () => {
  const B = browser(), F = await B.play(new Map(), { pic: 2 }); F.on('fight', 60).die(); B.at += HOUR; const G = await B.play(); const away = async (ms) => { G.bye(); B.at += ms; await G.again(); clearInterval(G.beat); };
  G.on('fight', 100); await away(MIN); assert.equal(B.kept().good, 0); G.play('fight', 100); await away(MIN); assert.equal(B.kept().good, 1, 'three minutes in two halves'); G.play('fight', 300); await away(31 * MIN); assert.equal(B.kept().good, 1, 'the same visit'); G.play('fight', 200); await away(MIN); assert.equal(B.kept().good, 2, 'half an hour later it is another one');
  G.play('fight', 1); await away(31 * MIN); G.play('fight', 200); assert.equal(G.card(), true); assert.deepEqual([B.kept().good, B.kept().step], [0, 2]);
});
test('where nobody stays for three minutes, being there is enough', () => {
  for (const k of ['fight', 'gym']) { assert.equal(proves(k, { [k]: 180 }), true); assert.equal(proves(k, { [k]: 179, menu: 900 }), false); }
  for (const k of ['map', 'menu']) { assert.equal(proves(k, { [k]: 5, fight: 175 }), true, k); assert.equal(proves(k, { fight: 900 }), false, k); assert.equal(proves(k, { [k]: 20 }), false, k); } assert.equal(proves('start', { menu: 60, gym: 120 }), true); assert.equal(proves('start', { menu: 60 }), false);
});
test('a step that has been given back and falls again is closed, until the game has another version', async () => {
  const B = browser(), visit = async (fell = false) => { const f = await B.play(); f.on('fight', 180); if (fell) f.die(); else f.bye(); B.at += HOUR; return f.step; };
  assert.equal(await visit(true), 0); for (let i = 0; i < 3; i++) assert.equal(await visit(), 1); assert.equal(await visit(true), 0, 'given back, and it falls again'); assert.deepEqual(B.kept().gave, { s: 0, v: '1' });
  for (let i = 0; i < 9; i++) assert.equal(await visit(), 1, 'closed'); assert.deepEqual(B.kept().shut, { s: 0, v: '1' }); B.version = '2'; for (let i = 0; i < 3; i++) assert.equal(await visit(), 1, 'another version: by the same rule'); assert.equal(await visit(), 0); assert.equal(await visit(), 0);
  { const b = browser(), go = async (fell) => { const f = await b.play(); f.on('fight', 180); if (fell) f.die(); else f.bye(); b.at += HOUR; return f.step; }; await go(true); for (let i = 0; i < 3; i++) await go(); assert.equal(await go(), 0); b.version = '2'; assert.equal(await go(true), 0); assert.equal(await go(), 1); assert.equal(b.kept().shut, null, 'it was given back to the version of before: this one has not had its turn yet'); }
  const s = { ...NEVER, step: 3, good: 3, shut: { s: 1, v: '1' } }; assert.deepEqual([giveBack(s, '1').step, giveBack(s, '1').say], [2, false], 'only down to the one that is closed, and nothing is said'); assert.equal(giveBack({ ...s, step: 2 }, '1').step, 2); assert.equal(giveBack({ ...s, step: 2 }, '2').good, 0);
});
test('the choice of the picture: by hand, under a step, on a phone with little memory', () => {
  const p = (q, o) => { const x = plan(q, o); return [x.tier, x.auto, x.top, x.small]; };
  assert.deepEqual([0, 1, 2, 3].map((q) => p(q)), [[2, true, 3, false], [0, false, 3, true], [3, false, 3, false], [LEAST, true, LEAST, true]], 'who has never fallen: as always'); assert.deepEqual([0, 1, 2, 3].map((q) => p(q, { step: 1 })), [[1, true, 1, false], [0, false, 3, true], [1, true, 1, false], [LEAST, true, LEAST, true]]);
  assert.deepEqual([0, 1, 2].map((q) => p(q, { step: 2 })), [[0, true, 0, true], [0, false, 0, true], [0, true, 0, true]]); for (const q of [0, 1, 2, 3]) assert.deepEqual(p(q, { step: 3 }), [LEAST, true, LEAST, true]);
  assert.deepEqual(p(0, { low: 2 }), [1, true, 2, true]); assert.deepEqual(p(0, { low: 1 }), [0, true, 2, true]); assert.deepEqual(p(2, { low: 1 }), [3, false, 3, false], 'by hand it is his phone'); assert.deepEqual(p(0, { low: 2, step: 1 }), [1, true, 1, true]); assert.deepEqual([undefined, 0.25, 1, 2, 4, 8].map(little), [0, 1, 1, 2, 0, 0]);
});
test('who touches the choice starts from zero, and the report remembers', async () => {
  const B = browser(), F = await B.play(new Map(), { q: 2 }); F.on('fight', 60).die(); B.at += HOUR; const G = await B.play(new Map(), { q: 2 }); assert.equal(G.step, 1, '«Alta» starts again at step 1'); assert.equal(plan(2, { step: G.step }).tier, 1); G.choose(); assert.deepEqual([G.step, G.words, B.kept().step, B.kept().at, B.kept().falls.length], [0, null, 0, 0, 1]);
  G.on('fight', 60); assert.equal(G.m.step, 0); G.die(); B.at += HOUR; assert.equal((await B.open(new Map(), { q: 2 })).step, 1, 'and falls as the first time');
});
test('«Rimetti com’era», «Va bene», and it is said once', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60).die(); B.at += HOUR; let G = await B.play(); assert.deepEqual(G.words, { undo: true, end: false }); G.undo(); assert.deepEqual([G.step, G.words, B.kept().step], [0, null, 0]); G.bye(); G = await B.play(); assert.deepEqual([G.step, G.words], [0, null]);
  G.on('fight', 60).die(); B.at += HOUR; G = await B.play(); G.told(); assert.deepEqual([G.step, G.words], [1, null]); G.bye(); G = await B.play(); assert.deepEqual([G.step, G.words], [1, null]);
});
test('two pages: the one that is alive is no fall, whoever cannot ask counts only its own tab', async () => {
  const B = browser(), one = await B.play(); one.on('fight', 5); const two = await B.open(); assert.equal(two.step, 0); assert.equal(B.marks.has(one.id), true, 'its mark stays there'); one.die(); B.at += MIN; assert.equal((await B.open()).step, 1, 'now it is');
  { const b = browser({ locks: false }), t = new Map(), f = await b.play(t); f.on('fight', 60).die(); b.at += MIN; const g = await b.open(); assert.equal(g.step, 0, 'no locks: another page never counts'); assert.equal(b.marks.has(f.id), true, 'and its mark is left alone: it may still be there'); g.bye(); b.at += 25 * HOUR; await b.open(); assert.equal(b.marks.has(f.id), false, 'a day later it is thrown away'); }
  { const b = browser({ locks: false }), t = new Map(), f = await b.play(t); f.on('fight', 60).die(); b.at += MIN; assert.equal((await b.open(t)).step, 1, 'its own tab does'); }
  { const b = browser(), t = new Map(), f = await b.play(t); f.on('fight', 5); const g = await b.open(new Map(t)); assert.equal(g.step, 0, 'a tab made as a copy of one that is open has the name of that one, and is not it'); assert.notEqual(g.id, f.id); }
  { const b = browser(), f = await b.play(), g = await b.play(); f.on('gym', 60); g.on('fight', 60); f.die(); g.die(); b.at += MIN; await b.open(); assert.equal(b.kept().falls[0].kind, 'fight', 'the last one that was in front'); }
  { const b = browser(), f = await b.play(), g = await b.play(); g.on('gym', 60); f.on('fight', 60); f.die(); g.die(); b.at += MIN; await b.open(); assert.equal(b.kept().falls[0].kind, 'fight', 'in whichever order they are found'); }
  { const b = browser(), f = await b.play(), g = await b.play(); f.on('fight', 60); g.on('fight', 60); f.die(); g.die(); b.at += MIN; const h = await b.open(); assert.deepEqual([h.step, b.kept().falls.length, b.left()], [1, 1, [h.id]], 'the whole browser has gone: one fall'); }
});
test('nothing can be kept, or there is rubbish: no exception, and no fall', async () => {
  const B = browser({ keeps: false }), F = await B.play(); F.on('fight', 60).die(); B.at += MIN; const G = await B.open(); assert.deepEqual([G.step, G.words], [0, null]); G.on('fight', 60); assert.equal(G.card(), true); G.undo(); G.told(); G.choose(); G.first(1);
  for (const t of ['', 'x', '[]', 'null', '7', '"a"', '{"step":9}', '{"step":-1,"say":true}', '{"step":"2","end":true}', '{"step":0,"say":true,"falls":{"length":3}}', '{"falls":[1,null,{"at":"x"},{"at":5,"kind":"moon","why":"card","pic":1}],"mute":[{}],"byes":[1,{}],"shut":{"s":9,"v":1},"gave":7,"at":-4,"good":1e9}']) {
    const b = browser(); b.box.set(KEY, t); const f = await b.play(); assert.deepEqual([f.step, f.words], [0, null], t); f.on('fight', 60).bye(); assert.deepEqual(mend(b.kept()), { ...NEVER, byes: [`${f.id}:1`] }, t);
  }
  for (const m of [null, 7, 'x', [], {}, { t: 'x', kind: 'fight' }, { t: -5, kind: 'fight' }, { t: T0, kind: 'moon' }, { t: NaN, kind: 'fight' }]) { const b = browser(); b.marks.set('ultimo-gong-page-x', m); assert.equal((await b.open()).step, 0, JSON.stringify(m)); assert.equal(b.marks.has('ultimo-gong-page-x'), false); }
  assert.equal(mend({ step: 2, was: 3 }).was, 2);
});
test('a clock that goes back invents nothing', async () => {
  const B = browser({ ios: true }), t = new Map(), F = await B.play(t); F.on('fight', 60).die(); B.at -= 3 * HOUR; assert.equal((await B.open(t)).step, 0, 'it cannot be known how soon the page is back'); assert.equal(how({ made: true, on: 60, t: T0 }, { now: T0 - 1, same: true, ios: true }), ''); assert.equal(how({ made: true, on: 60, t: T0 }, { now: T0, same: true, ios: true }), 'back');
});
test('the goodbye is said in two places, and either is enough', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60); const m = structuredClone(B.marks.get(F.id)); F.bye(); B.marks.set(F.id, m); assert.equal((await B.open()).step, 0, 'the page was closed before the shelf had heard it'); assert.equal(B.marks.has(F.id), false);
  const G = await B.play(); G.on('fight', 60); const was = B.box.get(KEY); G.bye(); B.box.set(KEY, was); assert.equal((await B.open()).step, 0, 'the browser was killed before localStorage was on the disk');
});
test('the browser is killed with the page before localStorage is on the disk: what had just happened is not forgotten', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60); const disk = B.box.get(KEY); F.die(); B.at += MIN; const G = await B.open(); assert.equal(G.step, 1); G.into('menu').die(); if (disk === undefined) B.box.delete(KEY); else B.box.set(KEY, disk); B.at += MIN; const H = await B.open(); assert.deepEqual([H.step, B.kept().falls.length], [STEPS, 2], 'twice in ten minutes, and not the first time once more'); assert.deepEqual(B.kept(), { ...mend(B.marks.get(KEY)), byes: B.kept().byes });
  H.undo(); H.bye(); const was = B.box.get(KEY); B.marks.delete(KEY); B.at += MIN; assert.equal((await B.open()).step, 1); assert.equal(B.box.get(KEY), was, 'and the other way round: the shelf has been emptied');
});
test('the marks: at a change of scene and every five seconds, never at every picture; none while nobody is looking', async () => {
  const B = browser(), F = await B.play(), n = B.writes; F.on('fight', 60); assert.equal(B.writes - n, 2 + 12); const w = B.writes; for (let i = 0; i < 600; i++) F.tick(16); assert.equal(B.writes, w); F.scene('fight', true); assert.equal(B.writes, w); F.bye(); const e = B.writes; F.write(); F.scene('menu', true); F.aside(true); F.tick(16); assert.equal(B.writes, e); assert.equal(B.marks.size, 0);
  await soon(); assert.equal(B.held.size, 0, 'and no lock is held: the browser may put the page away'); await F.again(); clearInterval(F.beat); assert.deepEqual([...B.held], [F.id]); assert.equal(B.marks.get(F.id).kind, 'menu');
});
test('a device on which it has never fallen writes nothing but its goodbye, and draws as always', async () => {
  const B = browser(); for (let i = 0; i < 12; i++) { const F = await B.play(); assert.deepEqual([F.step, F.s.low, F.words], [0, 0, null]); F.on('fight', 240); F.play('menu', 60); F.on('gym', 200); F.bye(); B.at += HOUR; } assert.deepEqual({ ...B.kept(), byes: [] }, NEVER); assert.equal(B.kept().byes.length, 4); assert.equal(B.marks.size, 0);
});
test('the shelf of the marks: where there is none, or it never answers, the game goes on', async () => {
  const quick = async (p) => { const t = Date.now(), r = await p; assert.ok(Date.now() - t < 2000); return r; };
  for (const idb of [() => undefined, () => { throw new Error('no'); }, () => ({ open: () => ({}) }), () => ({ open: () => { const q = {}; setTimeout(() => q.onerror?.({}), 1); return q; } })]) { const S = new Shelf(idb, 30); assert.deepEqual(await quick(S.all()), {}); await quick(S.set('a', { t: 1 })); S.now('a', null); }
  // A database of a page: what is asked of it is sent before the call comes back (commit), and one that has been closed meanwhile is no exception.
  const log = [], db = { transaction: () => ({ objectStore: () => ({ put: (v, k) => log.push(['put', k]), delete: (k) => log.push(['delete', k]) }), commit: () => log.push(['commit']) }), close() {} }, S = new Shelf(() => ({ open: () => { const q = { result: db }; setTimeout(() => q.onsuccess(), 1); return q; } }), 50);
  await S.set('a', { t: 1 }); S.now('a', { t: 2 }); S.now('a', null); assert.deepEqual(log, [['put', 'a'], ['commit'], ['put', 'a'], ['commit'], ['delete', 'a'], ['commit']]); db.transaction = () => { throw new Error('closing'); }; S.now('a', null);
});
test('under a ceiling of ours what the phone has held says nothing: what was known of it stays', () => {
  const was = { menu: [3, 1, 1], fight: [2, 0.9], gym: [3, 1] }; assert.deepEqual(held({ menu: [1, 1], fight: [1, 1], gym: [1, 0.8], map: [1, 1] }, was, 1), { menu: [3, 1, 1], fight: [2, 0.9], gym: [1, 0.8] }, 'only where it was late, or lighter still, there is something new'); assert.deepEqual(held({ menu: [0, 1], fight: [1, 1] }, null, 1), { menu: [0, 1] }); assert.deepEqual(held({ menu: [1, 1] }, { menu: 7 }, 1), {});
});

// ---- in the game: main.js and the stage as they are, with a page that is only pretended -------------------------------------
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
const mem = new Map(), PACE = 'ultimo-gong-pace2', heard = {}; Object.assign(globalThis, { window: globalThis, document: any(), addEventListener: (k, f) => { (heard[k] ||= []).push(f); }, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: box(mem), location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } }); document.addEventListener = globalThis.addEventListener; document.hidden = false;
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await soon(); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud;
const { falls } = await import('../web/src/falls.js'), { Stage } = await import('../web/src/stage.js'), { Pacer } = await import('../web/src/pacer.js'), { isSave } = await import('../web/src/career.js'); clearInterval(falls.beat);
/** The game, with a stage that only counts, and the memory of a device where it is at this step. */
function game(step = 0, quality = 0, low = 0) {
  mem.clear(); mem.set(KEY, JSON.stringify({ step, was: 0, kind: 'fight', at: step ? T0 : 0, low })); Object.assign(falls, { s: mend(JSON.parse(mem.get(KEY))), step, m: { kind: 'menu', made: true, pic: 2, step, far: false }, up: false, secs: {}, proved: false }); const A = Object.create(App.prototype), log = [], w = plan(quality, { step, low });
  const stage = Object.assign(Object.create(Stage.prototype), { least: w.tier < 0, pacer: new Pacer([1, 1.3, 1.7, 2.2], { ...w, tier: Math.max(0, w.tier), top: Math.max(0, w.top) }), resize() { log.push(this.pic); } });
  return Object.assign(A, { log, stage, career: { s: { set: { quality, rate: 0 } }, save() {}, store: {}, moved: null }, friend: { active: false, away() {} }, ads: { hushed: false }, host: {}, sound: { ctx: null, unlock() {}, play() {}, ui() {} }, input: {}, ui: { options() {} }, mode: 'menu', paused: false, glance: () => false, newSet() {}, hold() {} });
}
test('in the game: another page that writes anything but the career does not make this one read it again', () => { assert.deepEqual([isSave('ultimo-gong'), isSave(null), isSave(KEY), isSave(PACE), isSave('ultimo-gong-more'), isSave('ads')], [true, true, false, false, false, false]); });
test('in the game: a touch on the choice of the picture takes the ceiling away, the one that was on already too', () => {
  const el = { closest: () => null, dataset: {}, parentNode: { children: [] } }; for (const [was, to, pic, top] of [[0, 0, 2, 3], [0, 2, 3, 3], [2, 2, 3, 3], [2, 0, 2, 3], [0, 1, 0, 3]]) { const A = game(1, was); assert.deepEqual([A.stage.pic, A.stage.pacer.top], [1, 1]); A.do('set:quality', String(to), el); assert.deepEqual([falls.step, A.stage.pic, A.stage.pacer.top, A.log.at(-1)], [0, pic, top, pic], `${was} → ${to}`); assert.equal(JSON.parse(mem.get(KEY)).step, 0); }
  const A = game(0, 0); A.stage.pacer.first = 2; A.do('set:quality', '2', el); A.do('set:quality', '0', el); assert.deepEqual([A.stage.pacer.first, A.stage.pacer.top], [2, 3], 'who has never fallen: the pace is the one of always');
});
test('in the game: under a step what the phone had held before is still there', () => {
  let A = game(1); mem.set(PACE, JSON.stringify({ fight: [3, 1, 1] })); A.stage.pacer.scene('fight'); assert.deepEqual(A.stage.pacer.kept.fight.slice(0, 2), [1, 1]); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)), { fight: [3, 1, 1] }); A.stage.pacer.set(0, true); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)).fight.slice(0, 2), [0, 1]);
  A = game(0); mem.set(PACE, JSON.stringify({ fight: [3, 1, 1] })); A.stage.pacer.scene('fight'); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)).fight.slice(0, 2), [2, 1], 'without one it is as always'); A = game(3); mem.set(PACE, '{"fight":[3,1]}'); A.stage.pacer.scene('fight'); A.keep(); assert.equal(mem.get(PACE), '{"fight":[3,1]}', 'the least picture is not a measure of the phone'); { const M = game(0, 3); mem.set(PACE, '{"gym":[3,1]}'); M.stage.pacer.scene('fight'); M.keep(); assert.equal(mem.get(PACE), '{"gym":[3,1]}', 'nor when he has chosen it'); }
});
test('in the game: what is put together is marked before it is, the goodbye of every end is said, and the mark of the next turn is a new one', async () => {
  const A = game(); falls.id = 'ultimo-gong-page-t'; const B = new Map(), real = falls.shelf; falls.shelf = { now: (id, m) => (m ? B.set(id, m) : B.delete(id)) }; falls.up = false; const fire = async (k) => { for (const f of heard[k]) try { f({ key: KEY }); } catch { /* the rest of the page is not there */ } await soon(); };
  document.hidden = false; await fire('visibilitychange'); assert.equal(B.get(falls.id)?.kind, 'menu'); A.loads('fight'); assert.equal(A.mode, 'loading'); assert.deepEqual([B.get(falls.id).kind, B.get(falls.id).made], ['fight', false]); await fire('blur'); assert.equal(B.get(falls.id).far, true); await fire('focus'); assert.equal(B.get(falls.id).far, false); const { turn } = B.get(falls.id);
  document.hidden = true; await fire('visibilitychange'); assert.equal(B.size, 0); document.hidden = false; await fire('visibilitychange'); assert.equal(B.get(falls.id).turn, turn + 1); await fire('pagehide'); assert.equal(B.size, 0); await fire('pageshow'); assert.equal(B.size, 1); A.away(); assert.equal(B.size, 0, 'the app says that it is behind'); A.back(); await soon(); assert.equal(B.size, 1); A.dead('x'); assert.equal(B.size, 0, 'a mistake of ours is no fall'); clearInterval(falls.beat); falls.shelf = real;
});
