// When the game falls on a phone (the card that draws has gone, the page has been closed, nothing moves) the next start is lighter; an end that was no fall changes nothing. The rules, one line for each way of ending, and the memory of a whole browser with its pages. In a real browser: tests/falls.mjs.
// Run: node --test tests/falls.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './three.mjs';
import { chosen, deaf, fall, Falls, giveBack, held, how, KEY, LEAST, little, mend, plan, proves, Shelf, STEPS, undo } from '../web/src/falls.js';

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, T0 = Date.UTC(2026, 11, 29, 12), NEVER = mend();
const box = (m) => ({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } });
/** A browser on a device: what it keeps, its locks, its clock (at), its battery, and the pages that are opened in it. */
function browser({ ios = false, version = '1', locks = true, keeps = true } = {}) {
  const B = { ios, version, at: T0, box: new Map(), marks: new Map(), held: new Set(), writes: 0, sure: [], power: null };
  const line = new Map(), L = { request: (name, f) => { const turn = (line.get(name) || Promise.resolve()).then(() => { B.held.add(name); return Promise.resolve(f()).finally(() => B.held.delete(name)); }); line.set(name, turn); return turn; }, query: async () => ({ held: [...B.held].map((name) => ({ name })), pending: [] }) };
  const shelf = { all: async () => (keeps ? structuredClone(Object.fromEntries(B.marks)) : {}), now(id, m, sure) { if (!keeps) return; B.writes++; if (sure) B.sure.push(id === KEY ? 'a fall' : m ? `${m.kind} ${m.made ? 'there' : 'being made'}` : 'goodbye'); if (m) B.marks.set(id, structuredClone(m)); else B.marks.delete(id); }, async set(id, m) { this.now(id, m); } };
  /** The game is opened in a tab. pic: what it draws; load: how long it takes until its first line runs. */
  B.open = async (tab = new Map(), { said = '', pic = null, q = 0, front = true, load = 5 } = {}) => {
    const t0 = B.at, F = new Falls({ box: () => { if (!keeps) throw new Error('private'); return box(B.box); }, tab: () => box(tab), shelf, locks: () => (locks ? L : undefined), now: () => B.at, clock: () => B.at - t0, battery: async () => { if (!B.power) throw new Error('it does not say'); return B.power; }, version: B.version, deaf: B.ios, every: 1e9 }); B.at += load * SEC;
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
    ['iPhone: the page is back by itself, on a phone that takes half a minute to open it: what counts is when it begins', true, same, (B, F) => gone(B, F.on('fight', 60), 15), 'back', 'fight', 30],
    // whoever has enough, and throws it away in those moments: once it is nothing, whatever it was doing. When the page is back at once in its own tab nobody has thrown it away
    ['Android: closed while the fight was being put together, and the page had no moment to say goodbye', false, other, (B, F) => gone(B, F.into('fight')), ''], ['Android: the same, and the page is back by itself', false, same, (B, F) => gone(B, F.into('fight'), 4), 'making'], ['Android: a fight that had just appeared, and then nothing', false, other, (B, F) => gone(B, F.on('fight', 15)), 'soon'],
    ['Android: closed while the game was being opened', false, other, (B, F) => gone(B, F), '', 'start'], ['Android: pictures that came more than twice late, and then nothing', false, other, (B, F) => gone(B, F.on('fight', 15, true)), 'late'],
    ['iPhone: thrown away while the fight was being put together', true, other, (B, F) => gone(B, F.into('fight')), ''], ['iPhone: the same moment, and the page is back by itself', true, same, (B, F) => gone(B, F.into('fight'), 4), 'making'],
    ['iPhone: thrown away while the game was being opened, for the first time and with a slow network', true, other, (B, F) => { B.at += 90 * SEC; F.write(); gone(B, F); }, '', 'start'], ['iPhone: the page goes while it is being opened, and is back by itself', true, same, (B, F) => gone(B, F, 4), 'making', 'start'],
    ['iPhone: a look at the menu, and thrown away', true, other, (B, F) => gone(B, F.play('menu', 6)), '', 'menu'], ['iPhone: a fight that had just appeared, thrown away', true, other, (B, F) => gone(B, F.on('fight', 15)), ''], ['iPhone: the same, and the page is back by itself', true, same, (B, F) => gone(B, F.on('fight', 15), 2), 'soon'],
    ['iPhone: nineteen seconds of it', true, same, (B, F) => { F.on('fight', 19); F.write(); gone(B, F, 2); }, 'soon'], ['iPhone: twenty', true, same, (B, F) => gone(B, F.on('fight', 20), 2), 'back'],
    ['iPhone: pictures that came more than twice late, and thrown away', true, other, (B, F) => gone(B, F.on('fight', 60, true)), ''], ['iPhone: the same, and the page is back by itself', true, same, (B, F) => gone(B, F.on('fight', 60, true), 2), 'late'],
    ['iPhone: no picture any more for five seconds, and it is back by itself', true, same, (B, F) => { F.on('fight', 60); B.at += 5 * SEC; F.write(); gone(B, F, 2); }, 'late'],
    ['Android: the battery is empty, and the phone switches off in the middle of a fight', false, other, (B, F) => { B.power.level = 0.02; B.power.tell(); gone(B, F.on('fight', 60), 3600); }, ''], ['Android: the same, while a fight was being put together', false, other, (B, F) => { B.power.level = 0.15; B.power.tell(); gone(B, F.into('fight'), 3600); }, ''],
    ['Android: nearly empty, but the charger is in', false, other, (B, F) => { Object.assign(B.power, { level: 0.02, charging: true }); B.power.tell(); gone(B, F.on('fight', 60)); }, 'gone'], ['Android: a battery that is all right', false, other, (B, F) => { B.power.level = 0.16; B.power.tell(); gone(B, F.on('fight', 60)); }, 'gone'],
    ['Android: nearly empty, but the page is back by itself: the phone was on', false, same, (B, F) => { B.power.level = 0.02; B.power.tell(); gone(B, F.on('fight', 60), 2); }, 'back'],
    ['iPhone: back in the menu after a fight, and thrown away at once', true, other, (B, F) => { F.play('menu', 30); F.on('fight', 60); F.play('menu', 5); gone(B, F); }, ''],
    ['iPhone: the list of the apps was open, in the first seconds of a fight', true, other, (B, F) => { F.on('fight', 5).aside(true); gone(B, F); }, ''], ['Android: the same', false, other, (B, F) => { F.on('fight', 60).aside(true); gone(B, F); }, ''], ['Android: back from the list, and then nothing', false, other, (B, F) => { F.on('fight', 60).aside(true); F.aside(false); gone(B, F); }, 'gone'],
    ['Android: the list, another app, and back into the game without a word from the window', false, other, async (B, F) => { F.on('fight', 60).aside(true); F.bye(); B.at += MIN; await F.again(); clearInterval(F.beat); F.play('fight', 30); gone(B, F); }, 'gone'],
    ['closed', false, other, (B, F) => { F.on('fight', 60).bye(); gone(B, F); }, ''], ['closed while a fight was being put together', true, other, (B, F) => { F.into('fight').bye(); gone(B, F); }, ''], ['opened again by hand, or by a new version', false, same, (B, F) => { F.on('fight', 60).bye(); gone(B, F, 1); }, ''],
    ['behind another app, and stopped by the phone an hour later', false, other, (B, F) => { F.on('fight', 60).bye(); B.at += HOUR; gone(B, F); }, ''],
    ['behind another app, back, and then nothing', false, other, async (B, F) => { F.on('fight', 60).bye(); B.at += HOUR; await F.again(); clearInterval(F.beat); F.play('fight', 30); gone(B, F); }, 'gone'],
  ];
  for (const [name, ios, where, what, why, kind = 'fight', load] of rows) {
    const B = browser({ ios }), tab = new Map(), hear = []; if (!ios) B.power = { level: 0.8, charging: false, addEventListener: (k, f) => hear.push(f), tell: () => { for (const f of hear) f(); } }; const F = await (kind === 'start' ? B.open(tab, { pic: 2 }) : B.play(tab, { pic: 2 })); await soon(); await what(B, F);
    const G = await B.open(where === same ? tab : new Map(), { load }), S = B.kept(); assert.deepEqual([G.step, S.falls?.at(-1)?.why || '', S.falls?.at(-1)?.kind || ''], [why ? 1 : 0, why, why ? kind : ''], name);
    assert.deepEqual(G.words, why ? { undo: true, end: false } : null, name);
    assert.equal((S.mute || []).length, why || S.byes?.some((x) => x.startsWith(F.id)) ? 0 : 1, `${name}: whoever has said nothing is only in the report`);
    G.bye(); B.at += MIN; const again = await B.open(new Map()); assert.equal(again.step, why ? 1 : 0, `${name}: counted once`); assert.equal(B.kept().falls.length, why ? 1 : 0, name);
  }
});
test('the card that draws has gone: a fall if somebody was looking', async () => {
  const B = browser({ ios: true }), F = await B.play(); F.on('fight', 30); const { at } = B; assert.equal(F.card(), true); assert.deepEqual(B.left(), [], 'and it is not counted again at the next start'); const G = await B.open(); assert.equal(G.step, 1); assert.deepEqual(B.kept().falls, [{ at, kind: 'fight', pic: 2, why: 'card' }]);
  { const b = browser(), f = await b.play(); f.on('fight', 30).bye(); assert.equal(f.card(), false, 'in the background'); b.at += HOUR; await f.again(); clearInterval(f.beat); b.at += 2900; assert.equal(f.card(), false, 'in the first moments after coming back'); assert.equal((await b.open()).step, 0); }
  { const b = browser(), f = await b.play(); f.on('fight', 30).bye(); b.at += HOUR; await f.again(); clearInterval(f.beat); b.at += 3100; assert.equal(f.card(), true, 'three seconds later'); }
  { const b = browser(), tab = new Map(); let f = await b.open(tab, { pic: 2 }); b.at += 1500; assert.equal(f.card(), false, 'as soon as it is opened: once it may be the habit of the phone'); f.bye(); b.at += 2000; f = await b.open(tab, { pic: 2 }); b.at += 1500; assert.equal(f.card(), true, 'not twice in a row, or it would start again for ever'); }
  { // two messages read in the same minute, and an iPhone that takes the card away each time: it is its habit, however often. A page opened behind another app is in front for the first time when he comes to it
    const b = browser({ ios: true }), tab = new Map(), away = async (f, sec) => { f.bye(); b.at += sec * SEC; await f.again(); clearInterval(f.beat); b.at += 200; const fell = f.card(); f.bye(); b.at += 3 * SEC; return fell; };
    for (const front of [true, true, false, false]) { const f = await b.open(tab, { pic: 2, front }); b.at += 2 * SEC; if (front) f.title(); assert.equal(await away(f, 5), false, 'back from another app'); } assert.equal((await b.open(tab)).step, 0); assert.deepEqual(b.kept().falls || [], []);
  }
  { const b = browser(), f = await b.play(); f.on('fight', 30).aside(true); assert.equal(f.card(), false, 'an advertisement was over the page'); f.aside(false); b.at += 1000; assert.equal(f.card(), false); }
});
test('ends that may be a fall and may not: once it is nothing, twice in a row it is one, before that kind of scene has held; three times while the game is being opened, where it may be thrown away unheard', async () => {
  const early = Object.assign((F) => F.write(), { early: true }), turn = async (ios, ...visits) => { const B = browser({ ios }), out = []; for (const f of visits) { const F = await (f.early ? B.open(undefined, { pic: 2 }) : B.play()); out.push(F.step); await f(F, B); if (F.up) F.die(); B.at += HOUR; } out.push((await B.open()).step); return [out.join(' '), B.kept().falls?.map((x) => `${x.why} ${x.kind}`).join(', ') || '', B.kept().mute?.length || 0]; }, phone = (...v) => turn(true, ...v), android = (...v) => turn(false, ...v);
  const making = (F) => F.into('fight'), first = (F) => F.on('fight', 12), late = (F) => F.on('fight', 60, true), good = (F) => F.on('fight', 20).bye(), short = (F) => F.on('fight', 19).bye(), long = (F) => F.on('fight', 60), menu = (F) => F.play('menu', 9), gym = (F) => F.into('gym'), map = (F) => F.into('map', 9), five = (f) => Array(5).fill(f), look = (k, n) => (F) => F.on(k, n), left = (k, n) => (F) => F.on(k, n).bye();
  assert.deepEqual(await phone(making), ['0 0', '', 1]); assert.deepEqual(await phone(making, making), ['0 0 1', 'making fight', 1]); assert.deepEqual(await phone(first, making), ['0 0 1', 'making fight', 1]); assert.deepEqual(await phone(late, first), ['0 0 1', 'soon fight', 1]); assert.deepEqual(await phone(map, map), ['0 0 1', 'making map', 1]); const still = (F, B) => { F.play('menu', 30); B.at += 5 * SEC; F.write(); }; assert.deepEqual(await phone(still, still), ['0 0 1', 'late menu', 1], 'no picture for five seconds');
  assert.deepEqual(await phone(making, good, making), ['0 0 0 0', '', 2], 'it has held in between'); assert.deepEqual(await phone(making, long, making), ['0 0 0 0', '', 3], 'the same, and even that one was thrown away'); assert.deepEqual(await phone(making, short, making), ['0 0 0 1', 'making fight', 1], 'nineteen seconds prove nothing'); assert.deepEqual(await phone(map, left('map', 5), map), ['0 0 0 0', '', 2], 'nobody stays long on the map'); assert.deepEqual(await phone(map, left('map', 4), map), ['0 0 0 1', 'making map', 1]);
  assert.deepEqual(await phone(making, gym), ['0 0 0', '', 2], 'another kind of scene is another matter'); assert.deepEqual(await android(making, gym, making, gym), ['0 0 0 1 2', 'making fight, making gym', 2], 'a phone that falls at whatever it puts together, and he tries now one and now the other'); for (const k of ['menu', 'gym', 'map']) assert.deepEqual(await phone(...five(k === 'menu' ? menu : look(k, 9))), ['0 0 0 0 0 0', '', 3], `who looks in for a moment, every day: ${k}`); assert.deepEqual(await phone(making, menu, making), ['0 0 0 1', 'making fight', 2], 'the menu proves nothing either'); for (const k of ['menu', 'gym', 'map']) assert.deepEqual(await phone(...five((F) => F.on(k, 60, true))), ['0 0 0 0 0 0', '', 3], `a computer without a graphics card, late at every picture, closed every day with the game in front: ${k}`); assert.deepEqual(await phone(...five((F) => F.into('gym', 12).play('gym', 2))), ['0 0 0 0 0 0', '', 3], 'the gym took twelve seconds: its pictures begin when it is there'); assert.deepEqual(await phone(making, (F) => { F.choose(); F.bye(); }, making), ['0 0 0 0', '', 2], 'he has chosen by himself: everything starts from zero');
  assert.deepEqual(await phone(early, early), ['0 0 0', '', 2], 'a slow network, and he is tired of it'); assert.deepEqual(await phone(early, early, early), [`0 0 0 ${STEPS}`, 'making start', 2], 'it has never come as far as the title'); assert.deepEqual(await phone(early, early, menu, early, early), ['0 0 0 0 0 0', '', 3], 'the title has been there');
  assert.deepEqual(await android(making), ['0 0', '', 1]); assert.deepEqual(await android(making, making), ['0 0 1', 'making fight', 1]); assert.deepEqual(await android(early), ['0 0', '', 1]); assert.deepEqual(await android(early, early), [`0 0 ${STEPS}`, 'making start', 1]); assert.deepEqual(await android(early, left('menu', 1), early), ['0 0 0 0', '', 2], 'the title has been there'); assert.deepEqual(await android(menu, early), [`0 1 ${STEPS}`, 'soon menu, making start', 0], 'it has fallen, and goes again before the title');
});
test('a phone that has fallen has no benefit of the doubt any more in that kind of scene; and at the title not before it has been seen again', async () => {
  for (const ios of [true, false]) {
    const B = browser({ ios }), tab = new Map(), F = await B.play(tab); F.on('fight', 60).die(); B.at += 2 * SEC; let G = await B.play(tab); assert.deepEqual([G.step, B.kept().falls.length], [1, 1]); G.bye(); B.at += HOUR; G = await B.play(); G.into('fight').die(); B.at += HOUR; const H = await B.play(); assert.deepEqual([H.step, B.kept().falls.length], [2, 2], 'at once'); H.into('gym').die(); B.at += HOUR; const I = await B.play(); assert.deepEqual([I.step, B.kept().falls.length, B.kept().doubt], [2, 2, { gym: 1 }], 'in another one as ever'); I.bye();
    { const b = browser({ ios }), t = new Map(); (await b.open(t, { pic: 2 })).die(); b.at += 2 * SEC; const g = await b.open(t); assert.equal(g.step, 1, 'back by itself while it was being opened'); g.die(); b.at += HOUR; const h = await b.play(); assert.deepEqual([h.step, b.kept().falls.length], [STEPS, 2], 'and again before the title'); h.bye(); b.at += HOUR; (await b.open(undefined, { pic: LEAST })).die(); b.at += HOUR; assert.deepEqual([(await b.open()).step, b.kept().falls.length, b.kept().doubt], [STEPS, 2, { start: 1 }], 'the title has been seen since: as ever'); }
  }
});
test('where the game may be closed without the page hearing it: an iPhone, a computer, a page inside another app; not a browser of Android, nor our own app there', () => {
  const A = 'Mozilla/5.0 (Linux; Android 14; Pixel 8', K = 'AppleWebKit/537.36 (KHTML, like Gecko)', I = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', M = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  for (const [ua, app = false] of [[`${I} Version/18.1 Mobile/15E148 Safari/604.1`], [`${I} CriOS/131.0 Mobile/15E148 Safari/604.1`], [I, true], [`${M} AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15`], [`${M} ${K} Chrome/131.0 Safari/537.36`], [`Mozilla/5.0 (Windows NT 10.0; Win64; x64) ${K} Chrome/131.0 Safari/537.36`], [`Mozilla/5.0 (X11; Linux x86_64) ${K} Chrome/131.0 Safari/537.36`], [`${A}; wv) ${K} Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram 356.0`], [undefined]]) assert.equal(deaf(ua ?? '', app), true, ua);
  for (const [ua, app = false] of [[`${A}) ${K} Chrome/131.0 Mobile Safari/537.36`], [`${A}) ${K} SamsungBrowser/27.0 Chrome/125.0 Mobile Safari/537.36`], ['Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'], [`${A}; wv) ${K} Version/4.0 Chrome/131.0 Mobile Safari/537.36`, true]]) assert.equal(deaf(ua, app), false, ua);
});
test('two windows with the game in them: the card goes in both, and it is one fall', async () => {
  const B = browser(), f = await B.play(), g = await B.play(); f.on('fight', 30); g.on('menu', 30); assert.equal(f.card(), true); B.at += 200; assert.equal(g.card(), true, 'both of them start again'); assert.deepEqual([B.kept().step, B.kept().falls.length, g.words], [1, 1, { undo: true, end: false }]); B.at += 3 * SEC; const h = await B.play(); assert.equal(h.step, 1); h.on('fight', 5); assert.equal(h.card(), true); assert.deepEqual([B.kept().step, B.kept().falls.length], [STEPS, 2], 'the next one is another fall');
  { const b = browser(), p = await b.play(), q = await b.play(); q.on('menu', 5); p.on('fight', 30); assert.equal(p.card(), true); b.at += 21 * SEC; q.write(); assert.equal(q.card(), true); assert.equal(b.kept().falls.length, 2, 'not together'); }
});
test('a computer that has slept with the game open: the card has gone meanwhile, and nobody has fallen', async () => {
  for (const first of [false, true]) { const B = browser(), F = await B.play(); F.on('fight', 30); B.at += 9 * HOUR; if (first) { F.write(); B.at += SEC; } assert.equal(F.card(), false, first ? 'its mark had come before' : 'at once'); F.bye(false); assert.equal((await B.open()).step, 0); }
  { const b = browser(), f = await b.play(); f.on('fight', 30); b.at += 9 * HOUR; f.write(); b.at += 4 * SEC; assert.equal(f.card(), true, 'four seconds after that somebody is playing'); }
  { const b = browser({ ios: true }); for (let i = 0; i < 4; i++) { const f = await b.play(); f.play('menu', 30); b.at += 9 * HOUR; f.write(); f.die(); b.at += HOUR; } assert.deepEqual([(await b.open()).step, b.kept().doubt], [0, {}], 'switched off as soon as it had woken up, every morning: its pictures had not stood still, it had slept'); }
  { const b = browser(), f = await b.play(); f.on('fight', 30); b.at += 40 * SEC; assert.equal(f.card(), true, 'nothing has moved for forty seconds, and then the card goes: that is a freeze'); }
});
test('who never says goodbye, and goes on playing: what has held gives the picture back all the same', async () => {
  const B = browser({ ios: true }), tab = new Map(), F = await B.play(tab); F.on('fight', 60).die(); B.at += SEC; let G = await B.play(tab); assert.equal(G.step, 1); for (let i = 0; i < 3; i++) { assert.equal(G.step, 1); G.on('fight', 185).die(); B.at += HOUR; G = await B.play(); } assert.deepEqual([G.step, B.kept().falls.length], [0, 1]);
  { const b = browser({ ios: true }), t = new Map(), f = await b.play(t); f.on('fight', 60).die(); b.at += SEC; let g = await b.play(t); for (let i = 0; i < 4; i++) { g.on('fight', 170).die(); b.at += HOUR; g = await b.play(); } assert.equal(g.step, 1, 'not for less than three minutes'); g.on('fight', 185); g.bye(); b.at += MIN; await g.again(); clearInterval(g.beat); g.play('fight', 10).die(); b.at += HOUR; assert.equal((await b.open(), b.kept()).good, 1, 'and once for each visit'); }
});
test('opened again before it has begun (a new version of the game): the tab still knows which page has fallen in it', async () => {
  const B = browser({ ios: true }), tab = new Map(), F = await B.play(tab); F.on('fight', 60).die(); B.at += SEC; const X = new Falls({ box: () => box(B.box), tab: () => box(tab), shelf: { all: () => new Promise(() => {}), set() {}, now() {} }, now: () => B.at, clock: () => 0, version: '1', deaf: true, every: 1e9 }); X.open(); await soon(); B.at += 2 * SEC; const G = await B.open(tab); assert.deepEqual([G.step, B.kept().falls[0]?.why], [1, 'back']);
});
test('a page that only waits to be opened again leaves no mark', async () => { const B = browser(), F = await B.play(); F.on('fight', 60); F.bye(false); await F.again(); assert.deepEqual([F.up, B.left()], [false, []]); { const b = browser(), f = await b.play(); f.bye(); f.bye(false); await f.again(); assert.equal(f.up, false, 'also when it has stopped behind another app'); } });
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
  const B = browser({ ios: true }), t = new Map(), F = await B.play(t); F.on('fight', 60).die(); B.at -= 3 * HOUR; assert.equal((await B.open(t)).step, 0, 'it cannot be known how soon the page is back'); assert.deepEqual(how({ made: true, on: 60, t: T0 }, { at: T0 - 1, same: true, deaf: true }), ['', false]); assert.deepEqual(how({ made: true, on: 60, t: T0 }, { at: T0, same: true, deaf: true }), ['back', true]);
});
test('the goodbye is said in two places, and either is enough', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60); const m = structuredClone(B.marks.get(F.id)); F.bye(); B.marks.set(F.id, m); assert.equal((await B.open()).step, 0, 'the page was closed before the shelf had heard it'); assert.equal(B.marks.has(F.id), false);
  const G = await B.play(); G.on('fight', 60); const was = B.box.get(KEY); G.bye(); B.box.set(KEY, was); assert.equal((await B.open()).step, 0, 'the browser was killed before localStorage was on the disk');
});
test('the browser is killed with the page before localStorage is on the disk: what had just happened is not forgotten', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60); const disk = B.box.get(KEY); F.die(); B.at += MIN; const G = await B.open(); assert.equal(G.step, 1); G.play('menu', 9).die(); if (disk === undefined) B.box.delete(KEY); else B.box.set(KEY, disk); B.at += MIN; const H = await B.open(); assert.deepEqual([H.step, B.kept().falls.length], [STEPS, 2], 'twice in ten minutes, and not the first time once more'); assert.deepEqual(B.kept(), { ...mend(B.marks.get(KEY)), byes: B.kept().byes });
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
test('a phone that goes down altogether, and has to be started again: what the browser has only handed over is lost with it, so the scenes, the goodbyes and the falls are written on the disk at once; the marks every five seconds are not', async () => {
  const B = browser(), F = await B.play(); F.on('fight', 60).aside(true); F.aside(false); F.bye(); B.at += MIN; await F.again(); clearInterval(F.beat); F.play('fight', 10); F.card(); assert.deepEqual(B.sure, ['start being made', 'menu there', 'fight being made', 'fight there', 'goodbye', 'fight there', 'a fall', 'goodbye']); assert.ok(B.writes > B.sure.length + 12);
  const how = [], db = { transaction: (...a) => { how.push(a[2]?.durability || 'relaxed'); return { objectStore: () => ({ put() {}, delete() {} }) }; }, close() {} }, S = new Shelf(() => ({ open: () => { const q = { result: db }; setTimeout(() => q.onsuccess(), 1); return q; } }), 50); await S.set('a', { t: 1 }); await S.set('a', { t: 2 }, true); S.now('a', { t: 3 }); S.now('a', null, true); assert.deepEqual(how, ['relaxed', 'strict', 'relaxed', 'strict']);
});
test('a shelf that answers late: the start does not wait for it, and it is used from then on', async () => {
  const log = [], db = { transaction: () => ({ objectStore: () => ({ put: (v, k) => log.push(k), delete: (k) => log.push(`-${k}`) }) }), close() { log.push('closed'); } }; let answer; const S = new Shelf(() => ({ open: () => { const q = { result: db }; answer = () => q.onsuccess(); return q; } }), 20), t = Date.now(); assert.deepEqual(await S.all(), {}); assert.ok(Date.now() - t < 1000); S.now('a', { t: 1 }); await soon(); assert.deepEqual(log, []); answer(); S.now('b', { t: 2 }); assert.deepEqual(log, ['b']); await S.set('b', null); assert.deepEqual(log, ['b', '-b']);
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
  mem.clear(); mem.set(KEY, JSON.stringify({ step, was: 0, kind: 'fight', at: step ? T0 : 0, low })); Object.assign(falls, { s: mend(JSON.parse(mem.get(KEY))), step, m: { kind: 'menu', made: true, pic: 2, step, far: false }, up: false, done: false, secs: {}, proved: false }); const A = Object.create(App.prototype), log = [], w = plan(quality, { step, low });
  const stage = Object.assign(Object.create(Stage.prototype), { least: w.tier < 0, lean: w.lean, r: { shadowMap: { enabled: w.tier >= 0 } }, pacer: new Pacer([1, 1.3, 1.7, 2.2], { ...w, tier: Math.max(0, w.tier), top: Math.max(0, w.top) }), resize() { log.push(this.pic); } });
  return Object.assign(A, { log, stage, career: { s: { set: { quality, rate: 0 } }, save() {}, store: {}, moved: null }, friend: { active: false, away() {} }, ads: { hushed: false }, host: {}, sound: { ctx: null, unlock() {}, play() {}, ui() {} }, input: {}, ui: { options() {} }, mode: 'menu', paused: false, glance: () => false, newSet() {}, hold() {} });
}
test('in the game: another page that writes anything but the career does not make this one read it again', () => { assert.deepEqual([isSave('ultimo-gong'), isSave(null), isSave(KEY), isSave(PACE), isSave('ultimo-gong-more'), isSave('ads')], [true, true, false, false, false, false]); });
test('in the game: a touch on the choice of the picture takes the ceiling away, the one that was on already too', () => {
  const el = { closest: () => null, dataset: {}, parentNode: { children: [] } }; for (const [was, to, pic, top] of [[0, 0, 2, 3], [0, 2, 3, 3], [2, 2, 3, 3], [2, 0, 2, 3], [0, 1, 0, 3]]) { const A = game(1, was); assert.deepEqual([A.stage.pic, A.stage.pacer.top], [1, 1]); A.do('set:quality', String(to), el); assert.deepEqual([falls.step, A.stage.pic, A.stage.pacer.top, A.log.at(-1)], [0, pic, top, pic], `${was} → ${to}`); assert.equal(JSON.parse(mem.get(KEY)).step, 0); }
  { const A = game(1, 0), line = { gone: 0, remove() { this.gone++; } }; A.ui.root = { querySelector: (q) => (q === '[data-o="fell"]' ? line : null) }; A.do('set:quality', '0', el); assert.equal(line.gone, 1, 'the line under it goes away with the step'); }
  const A = game(0, 0); A.stage.pacer.first = 2; A.do('set:quality', '2', el); A.do('set:quality', '0', el); assert.deepEqual([A.stage.pacer.first, A.stage.pacer.top], [2, 3], 'who has never fallen: the pace is the one of always');
});
test('in the game: «Minima» by hand, and left again: the picture, the save, the shadows, and what waits on the card', () => {
  const el = { closest: () => null, dataset: {}, parentNode: { children: [] } }, A = game(0, 0), see = () => [A.stage.pic, A.stage.lean, A.stage.r.shadowMap.enabled, A.career.s.set.quality, A.career.s.set.least, A.log.at(-1)], put = (v) => A.do('set:quality', v, el);
  put('3'); assert.deepEqual(see(), [-1, true, false, 1, true, -1]); put('1'); assert.deepEqual(see(), [0, false, true, 1, undefined, 0]); put('3'); put('0'); assert.deepEqual(see(), [2, false, true, 0, undefined, 2]); put('3'); put('2'); assert.deepEqual(see(), [3, false, true, 2, undefined, 3]); assert.ok(!('least' in A.career.s.set));
  const B = game(2, 0); assert.deepEqual([B.stage.pic, B.stage.lean], [0, true]); B.do('set:quality', '0', el); assert.deepEqual([B.stage.pic, B.stage.lean], [2, false], 'with the step goes what it asked for');
});
test('in the game: under a step what the phone had held before is still there', () => {
  let A = game(1); mem.set(PACE, JSON.stringify({ fight: [3, 1, 1] })); A.stage.pacer.scene('fight'); assert.deepEqual(A.stage.pacer.kept.fight.slice(0, 2), [1, 1]); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)), { fight: [3, 1, 1] }); A.stage.pacer.set(0, true); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)).fight.slice(0, 2), [0, 1]);
  A = game(0); mem.set(PACE, JSON.stringify({ fight: [3, 1, 1] })); A.stage.pacer.scene('fight'); A.keep(); assert.deepEqual(JSON.parse(mem.get(PACE)).fight.slice(0, 2), [2, 1], 'without one it is as always'); A = game(3); mem.set(PACE, '{"fight":[3,1]}'); A.stage.pacer.scene('fight'); A.keep(); assert.equal(mem.get(PACE), '{"fight":[3,1]}', 'the least picture is not a measure of the phone'); { const M = game(0, 3); mem.set(PACE, '{"gym":[3,1]}'); M.stage.pacer.scene('fight'); M.keep(); assert.equal(mem.get(PACE), '{"gym":[3,1]}', 'nor when he has chosen it'); }
});
test('in the game: what is put together is marked before it is, the goodbye of every end is said, and the mark of the next turn is a new one', async () => {
  const A = game(); falls.id = 'ultimo-gong-page-t'; const B = new Map(), real = falls.shelf; falls.shelf = { now: (id, m) => (m ? B.set(id, m) : B.delete(id)) }; falls.up = false; const fire = async (k) => { for (const f of heard[k]) try { f({ key: KEY }); } catch { /* the rest of the page is not there */ } await soon(); };
  document.hidden = false; await fire('visibilitychange'); assert.equal(B.get(falls.id)?.kind, 'menu'); A.loads('fight'); assert.equal(A.mode, 'loading'); assert.deepEqual([B.get(falls.id).kind, B.get(falls.id).made], ['fight', false]); await fire('blur'); assert.equal(B.get(falls.id).far, true); await fire('focus'); assert.equal(B.get(falls.id).far, false); for (const k of ['pointerdown', 'keydown']) { await fire('blur'); assert.equal(B.get(falls.id).far, true); await fire(k); assert.equal(B.get(falls.id).far, false, 'an advertisement has been closed, and the window does not say that it has the fingers again: a touch does'); } const { turn } = B.get(falls.id);
  document.hidden = true; await fire('visibilitychange'); assert.equal(B.size, 0); document.hidden = false; await fire('visibilitychange'); assert.equal(B.get(falls.id).turn, turn + 1); await fire('pagehide'); assert.equal(B.size, 0); await fire('pageshow'); assert.equal(B.size, 1); A.away(); assert.equal(B.size, 0, 'the app says that it is behind'); A.back(); await soon(); assert.equal(B.size, 1); A.dead('x'); assert.equal(B.size, 0, 'a mistake of ours is no fall'); clearInterval(falls.beat); falls.shelf = real;
});

// ---- on the spot, and what is said -------------------------------------------------------------------------------------
const { T } = await import('../web/src/text.js'), { shell } = await import('../web/src/bridge.js'), { Ui } = await import('../web/src/ui.js'), { eased } = await import('../web/src/falls.js');
/** The veil over the page, how many times the page has been loaded again, and what waits for its time. */
function spot(A, f) {
  const veil = { innerHTML: '', classes: new Set(['off']), classList: { add: (c) => veil.classes.add(c), remove: (c) => veil.classes.delete(c) } }, log = { veil, reloads: 0, waits: [] }, was = [document.getElementById, globalThis.setTimeout, location.reload];
  document.getElementById = (id) => (id === 'veil' ? veil : any()); globalThis.setTimeout = (g, ms) => { log.waits.push([ms, g]); return 0; }; location.reload = () => { log.reloads++; }; try { f(log); } finally { [document.getElementById, globalThis.setTimeout, location.reload] = was; } return log;
}
const ring = (step, q) => { const A = game(step, q); let n = 0; Object.assign(A, { mode: 'fight', held: () => n, hold() { n++; return true; } }); Object.assign(falls, { up: true, front: performance.now() - 9000, shelf: { now() {} }, look: () => [false, A.stage.pic] }); return A; };
test('on the spot: the fight stops and is put by, he is told, and it starts again by itself', () => {
  const A = ring(0); spot(A, (l) => {
    A.blind(); assert.deepEqual([A.held(), A.mode, l.reloads, l.waits.map((w) => w[0])], [1, 'dead', 0, [3000]]); assert.ok(l.veil.innerHTML.includes(T.falls.still(true))); assert.match(T.falls.still(true), /la carriera è salva/); assert.deepEqual([...l.veil.classes], ['over'], 'the last picture is seen under the words'); assert.deepEqual([falls.s.step, falls.s.falls.at(-1).why], [1, 'card']);
    const words = l.veil.innerHTML; A.dead(T.crash); assert.equal(l.veil.innerHTML, words, 'what was being put together fails now, and does not write over them'); l.waits[0][1](); l.waits[0][1](); assert.equal(l.reloads, 1, 'the card is not back: all the same, and once');
  });
  { const B = ring(0); B.room = { no: true }; spot(B, (l) => { B.blind(); assert.doesNotMatch(l.veil.innerHTML, /salva/, 'where nothing can be kept it is not said that it is'); }); }
  { const C = ring(0); document.hidden = true; try { spot(C, (l) => { C.blind(); assert.deepEqual([C.mode, l.veil.innerHTML, C.held(), falls.s.step], ['fight', '', 0, 0], 'behind another app nobody is told'); }); } finally { document.hidden = false; } falls.up = false; C.stage.lost = true; spot(C, (l) => { C.back(); assert.equal(C.mode, 'dead'); assert.deepEqual([falls.s.step, l.waits.at(-1)[0]], [0, 3000], 'he is back, and the card is not: it is no fall, and it starts again'); }); clearInterval(falls.beat); }
});
test('on the spot, while a fight is being put together: what was going on ends in silence, nothing is drawn and nobody walks to the ring', () => {
  const A = ring(0); A.mode = 'loading'; spot(A, (l) => {
    A.blind(); const words = l.veil.innerHTML, s = falls.s.falls.length; A.mode = 'intro'; const asked = []; globalThis.requestAnimationFrame = (f) => asked.push(f); A.frame(performance.now()); assert.equal(asked.length, 0, 'no picture is asked for');
    falls.up = true; A.blind(); assert.deepEqual([l.veil.innerHTML, falls.s.falls.length, l.waits.length], [words, s, 1], 'one card, one fall, one start');
  });
  assert.match(String(App.prototype.fight), /const unwanted = \(\) => \{ if \(this\.blank\) return true;/); assert.match(String(App.prototype.fight), /if \(unwanted\(\)\) return;\n    this\.loading = false; this\.strode = 0;/);
});
test('on the spot, while the game is being opened: it ends there, and nothing comes over the words', () => {
  const [, ...steps] = String(App.prototype.boot).split('new Stage(')[1].split(/\bawait /); assert.ok(steps.length >= 5); for (const s of steps) assert.match(s, /^[^\n]*; if \(this\.unlit\(\)\) return;/, 'after everything that is waited for');
  const A = ring(3); A.mode = 'boot'; A.stage.lost = true; spot(A, (l) => { assert.equal(A.unlit(), true); assert.equal(A.unlit(), true); assert.deepEqual([A.mode, A.ended, [...l.veil.classes], falls.s.falls.length], ['dead', true, ['over'], 1]); assert.ok(l.veil.innerHTML.includes(T.falls.end(false))); });
  { const B = ring(0); B.mode = 'boot'; spot(B, () => { assert.equal(B.unlit(), false); assert.equal(B.mode, 'boot'); }); }
  { const C = ring(0); C.mode = 'boot'; C.stage.lost = true; document.hidden = true; try { spot(C, (l) => { assert.deepEqual([C.unlit(), l.veil.innerHTML], [false, ''], 'behind another app it goes on'); document.hidden = false; assert.equal(C.unlit(), true, 'and he is told as soon as he is back'); }); } finally { document.hidden = false; } }
});
test('on the spot, against a friend, when it is the least picture that has fallen: at once all the same, and he is told afterwards', () => { const A = ring(3); A.friend.active = true; spot(A, (l) => { A.blind(); assert.deepEqual([A.ended, l.reloads, l.waits.length, falls.words], [false, 1, 0, { undo: false, end: true }]); }); });
test('on the spot, against a friend: nothing stops, at once', () => { const A = ring(0); A.friend.active = true; spot(A, (l) => { A.blind(); assert.deepEqual([A.held(), l.reloads, l.waits.length], [0, 1, 0]); assert.equal(falls.s.step, 1); }); });
test('on the spot, when it is the least picture that has fallen: the truth, and it is he who tries again', () => {
  for (const [step, q] of [[3, 0], [0, 3]]) { const A = ring(step, q); spot(A, (l) => { A.blind(); assert.ok(l.veil.innerHTML.includes(T.falls.end(false))); assert.deepEqual([l.reloads, l.waits.length, A.ended, falls.words], [0, 0, true, { undo: false, end: true }], `${step} ${q}`); l.veil.onclick(); assert.equal(l.reloads, 1); assert.equal(falls.words, null, 'it has been said: not again on the main page'); }); }
  assert.match(T.falls.end(false), /forse.*Chiudi le altre app, riavvia il telefono e aggiorna il browser/); assert.match(T.falls.end(true), /aggiorna il sistema/);
});
/** The main page, with what is asked of it. */
const hall = (step) => { const A = game(step), said = []; falls.s = mend({ ...falls.s, step, was: 0, kind: 'fight', at: Date.now(), say: step > 0 }); mem.set(KEY, JSON.stringify(falls.s)); falls.step = step; return Object.assign(A, { said, endDrill() {}, take: (w) => !!w, veil() {}, input: { enable() {} }, hud: { clear() {} }, lobby: { player() {} }, hall() {}, toast: (t) => said.push(t), ui: { hub: (w, tell) => said.push(w || (tell ? 'tell' : '')) }, sound: { audience() {}, muffle() {}, music() {} }, career: { ...A.career, s: { ...A.career.s, lesson: true, swipe: true }, started: true, tick: () => null, player: () => null, unsaid: false, arrears: () => null } }); };
test('one message at a time, the fall first, and none is lost', async () => {
  const A = hall(1); A.waiting = {}; A.went = { how: 0 }; A.career.unsaid = true; let owed = { coins: 5, moves: [] }; A.career.arrears = () => { const o = owed; owed = null; return o; };
  const next = async () => { await A.hub(); return A.said.at(-1); }; assert.deepEqual(await next(), { fell: T.falls.told, undo: true }); A.waiting = null; assert.equal(await next(), T.adaFound); assert.equal(A.said.length, 2);
  A.went = { how: 0 }; assert.equal(await next(), T.adaMoved(0)); assert.equal(await next(), 'tell'); A.career.unsaid = false; assert.equal((await next())[1], 'division'); assert.equal(await next(), ''); const B = hall(1); B.went = { how: 0 }; await B.hub(); await B.hub(); assert.deepEqual(B.said, [{ fell: T.falls.told, undo: true }, T.adaMoved(0)]);
  const C = hall(0); await C.hub(); assert.deepEqual(C.said, [''], 'where it has never fallen nothing is said');
  const D = hall(1); let taken = 0; D.career.unsaid = true; D.career.arrears = () => { taken++; return { coins: 5, moves: [] }; }; await D.hub(); assert.deepEqual([D.said, taken, D.career.s.act], [[{ fell: T.falls.told, undo: true }], 0, undefined], 'what else there is to say is neither taken nor marked as said'); await D.hub(); assert.deepEqual([D.said.at(-1), D.career.s.act], ['tell', true]);
});
test('«Rimetti com’era» on the main page: at once if it can, by opening the game again where the skins have to be made again', () => { let A = hall(1); let n = 0; A.restart = () => n++; A.hub = () => A.said.push('hub'); A.asWas(); assert.deepEqual([falls.step, A.stage.pic, n, A.said], [0, 2, 0, ['hub']]); for (const step of [2, 3]) { A = hall(step); A.restart = () => n++; A.asWas(); assert.equal(falls.step, 0); } assert.equal(n, 2); });
test('the browser does not draw: what to do, where the game has been drawn before; that the phone is too old only where it has never been', () => {
  const A = game(0); assert.equal(A.refused(null), T.noGl); assert.equal(A.refused({ menu: [2, 1] }), T.falls.no(false)); falls.s.falls.push({ at: T0, kind: 'menu', pic: 2, why: 'card' }); assert.equal(A.refused(null), T.falls.no(false)); assert.match(T.falls.no(false), /Chiudilo del tutto e riaprilo: la carriera è salva/); assert.match(T.falls.no(true), /Chiudila del tutto e riaprila/); assert.match(String(App.prototype.boot), /return this\.dead\(this\.refused\(memo\)\)/);
});
/** The main page as the interface makes it, with a career of its own. */
const { Career } = await import('../web/src/career.js');
function main(words, kept = null) {
  const c = new Career({ read: () => null, write: () => true }); c.begin({ id: 'p_nino', name: 'Nino', south: false }); Object.assign(c.s, { lesson: false, fight: kept }); const U = Object.assign(Object.create(Ui.prototype), { app: { career: c, mail: null, home: { news: false }, host: { strip: () => '' }, keptFoe: () => 'Specchio', keptCard: () => null }, set(h) { this.html = h; }, stripOf: () => '', root: { querySelector: () => null } }); U.hub(words); return U.html;
}
test('on the main page after a fall: her words, the way back into the fight that waits, and the picture of before only where it can be had', () => {
  const said = (h) => [...h.slice(h.indexOf('class="note1"'), h.indexOf('class="strap"')).matchAll(/data-a="(\w+)"[^>]*>(?:<[^>]*>)*([^<]*)/g)].map((m) => [m[1], m[2]]), kept = { kind: 'foe', id: 'specchio', stake: 300, pic: { m: { phase: 'fight', round: 2 } } };
  assert.deepEqual(said(main({ fell: T.falls.told, undo: true })), [['fellOk', T.falls.ok], ['fellUndo', T.falls.undo]]); assert.deepEqual(said(main({ fell: T.falls.told, undo: true }, kept)), [['fightBack', T.falls.back], ['fellOk', T.falls.ok], ['fellUndo', T.falls.undo]]); assert.deepEqual(said(main({ fell: T.falls.end(false), undo: false }, kept)), [['fightBack', T.falls.back], ['fellOk', T.falls.ok]]);
  assert.ok(main({ fell: T.falls.told, undo: true }).includes(T.falls.told)); assert.deepEqual(said(main('')), []);
});
test('under the choice of the picture: since when, and what takes it away; nothing where it has never fallen', () => {
  assert.deepEqual([[0, 1], [0, 2], [0, 3], [2, 1], [1, 1], [1, 2], [1, 3], [3, 3], [0, 0], [2, 0]].map(([q, step]) => eased(q, { step })), ['step', 'step', 'step', 'step', '', '', 'step', '', '', '']); assert.deepEqual([0, 1, 2, 3].map((q) => eased(q, { low: 2 })), ['low', '', '', '']);
  const page = (s, q = 0) => { Object.assign(falls, { s: mend(s), step: s.step || 0 }); const U = Object.assign(Object.create(Ui.prototype), { app: { input: {}, home: {}, host: { privacy: {} }, heat: null, career: { s: { set: { quality: q, rate: 1, music: 1, sfx: 1, amb: 1 } } } }, set(h) { this.html = h; } }); U.options(); return /<p[^>]*data-o="fell"[^>]*>([^<]*)</.exec(U.html)?.[1]; };
  assert.equal(page({}), undefined); assert.match(page({ step: 1, kind: 'fight', at: new Date(2026, 11, 8, 14).getTime() }), /^La grafica è più leggera da quando il gioco si è bloccato in un incontro \(08\/12\/2026\)\. .*se tocchi una scelta qui sopra vale quella\.$/); assert.equal(page({ low: 2 }), T.falls.low); assert.equal(page({ low: 2 }, 2), undefined);
  { const s = { step: 1, kind: 'fight', at: T0 }, back = /torna piena da sola/, never = /si è bloccato di nuovo: non torna piena prima del prossimo aggiornamento del gioco\. Se tocchi una scelta qui sopra vale quella\.$/; assert.match(page(s), back); assert.doesNotMatch(page(s), never); const shut = { ...s, shut: { s: 0, v: '1' } }; assert.match(page(shut), never, 'it does not promise what will not come'); assert.doesNotMatch(page(shut), back); }
});
test('the report: what is being drawn now, and the last falls with where and why', () => {
  const env = { version: '1', device: 'Android', os: '', where: 'browser', screen: [360, 800], dpr: 3, gpu: '', ctrl: 0, pad: '', quality: 0, rate: 0, hz: 60, aim: 60 }, at = new Date(2026, 11, 29, 14, 5).getTime(), tell = (s, pic) => T.diag.text(null, { ...env, pic, fell: mend(s), eased: eased(0, mend(s)) }).split('\n');
  assert.ok(tell({}, 2).includes('Immagine di adesso: dettaglio 3 su 4.')); assert.ok(!tell({}, 2).some((l) => /blocc/.test(l)), 'where it has never fallen not a word'); const L = tell({ step: 3, at, kind: 'fight', falls: [{ at, kind: 'fight', pic: 2, why: 'gone' }, { at, kind: 'menu', pic: 0, why: 'card' }], mute: [{ at, kind: 'gym' }] }, -1);
  assert.ok(L.includes('Immagine di adesso: grafica minima, tenuta più leggera dopo un blocco.')); assert.ok(L.includes('29/12/2026, 14:05: in un incontro, dettaglio 3 su 4; si è chiuso senza saluto')); assert.ok(L.includes('29/12/2026, 14:05: nel menu, dettaglio 1 su 4; l’immagine si è fermata')); assert.ok(L.includes('Chiuso senza saluto, non contato come blocco: 29/12/2026, 14:05.')); assert.ok(!T.diag.text(null, env).includes('Immagine di adesso'), 'and who does not know it says nothing');
  const A = game(1); A.env = () => env; A.heat = { state: null }; Object.defineProperty(A.stage, 'pulse', { value: null }); falls.s.falls.push({ at, kind: 'map', pic: 2, why: 'card' }); const R = A.report(); assert.ok(R.includes('Immagine di adesso: dettaglio 2 su 4, tenuta più leggera dopo un blocco.') && R.includes('sulla mappa, dettaglio 3 su 4'), R);
});
test('no word of a programmer in what he reads, and no cause that nobody knows', () => { const all = [T.falls.still(true), T.falls.still(false), T.falls.no(true), T.falls.no(false), T.falls.told, T.falls.end(true), T.falls.end(false), T.falls.low, ...Object.keys(T.falls.where).flatMap((k) => [T.falls.line('1/1/2027', k), T.falls.line('1/1/2027', k, true)]), ...Object.values(T.falls.why)].join(' '); assert.doesNotMatch(all, /crash|memoria piena|WebGL|GPU|scheda|contesto|pagina web|processo|renderer|perché (il|la) /i); });
