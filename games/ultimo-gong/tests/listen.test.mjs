// The film with all the sounds of the game (tools/listen.mjs), looked at without a browser: its table is played here on the methods of the game itself, that write down the name of every sound they are asked for, and what the tool does with a tape is done
// to tapes made by hand. Run: node --test tests/listen.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import './three.mjs';
import { AAC, AFTER, AGAIN, BEFORE, LEFT_OUT, FILMS, LEAD, MOST, SAME, SHORT, WORDS, acts, cards, lay, lit, looks, measure, piece, said, shape, spot, stops, tapes } from '../tools/listen.mjs';
import { db, join, RATE, reel, src } from '../tools/film.mjs';
import { FPS } from '../tools/film_shots.mjs';
import { CAREER } from '../tools/shoot.mjs';
import { foe } from '../web/src/roster.js';
import { familyOf } from '../web/src/signs.js';
import { Match, playerSpec } from '../web/src/sim.js';
import { MOVES } from '../web/src/specials.js';
import { T } from '../web/src/text.js';
// A page that answers anything to whoever asks, as in joined.test.mjs: enough for main.js to be loaded here.
const any = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : k in t ? t[k] : (t[k] = any())), set: (t, k, v) => { t[k] = v; return true; }, apply: () => any(), construct: () => any() });
Object.assign(globalThis, { window: globalThis, document: any(), addEventListener() {}, requestAnimationFrame: () => 0, innerWidth: 390, innerHeight: 844, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: { search: '', hash: '', hostname: 'localhost', protocol: 'http:', href: 'http://localhost/' } });
const loud = console.error; console.error = () => {}; const { App } = await import('../web/src/main.js'); await new Promise((ok) => setTimeout(ok, 50)); console.error = loud;
const { recipes, Sound, SONGS } = await import('../web/src/audio.js'), { CUES } = await import('../web/src/bout.js'), { Career } = await import('../web/src/career.js'), { thump } = await import('../web/src/app-ring.js');
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), FILM = Object.keys(FILMS), all = FILM.flatMap((f) => cards(f)), made = recipes().map((x) => x.name), plain = (s) => s.toLowerCase().replace(/[^\p{L} ]+/gu, ' ').trim();
/** What the game is asked to play on a card that is played alone: the names, in their order, and with what. The real game, less what is seen, in a fight of the career. */
const asked = (c) => {
  const m = new Match({ player: playerSpec(CAREER.stats), foe: foe('bullone'), seed: 1 }), S = new Sound(), l = []; m.start(); m.stand(1.2); S.log = []; S.alone = true; const P = S.play; S.play = function (name, o) { l.push([name, o || {}]); return P.call(this, name, o); }; const own = S.play;
  const g = Object.assign(Object.create(App.prototype), { career: new Career({ read: () => structuredClone(CAREER), write() {}, keep() {} }), bout: { match: m }, gym: {}, friend: { active: false }, hud: any(), ui: any(), input: Object.assign(any(), { raw: false }), sound: S, buzz() {}, hold() {}, mode: 'fight', paused: true });
  for (const [t, f] of acts(c)) new Function('g', 'm', 't', f)(g, m, t); assert.equal(S.play, own, `${c.say}: what gets through is all of it again`); return c.lets ? l.filter(([n]) => c.lets.includes(n)) : l;
};
const heard = (c) => [...new Set([...(c.on ? asked(c).map(([n]) => n) : []), ...(c.hears || [])])];

test('all the sounds: every one that the game makes is on a card, or it is said why it is not; and no card is silent', () => {
  const on = new Map(); for (const c of all) { if (c.song) { assert.ok(SONGS[c.song], c.song); continue; } const l = heard(c); assert.ok(l.length, `${c.n}, «${c.say}»: nothing is asked for`); for (const n of l) { assert.ok(made.includes(n), `${c.say}: ${n}`); if (!on.has(n)) on.set(n, c.n); } }
  const why = (n) => LEFT_OUT.find(([r]) => r.test(n)); for (const n of made) { assert.notEqual(on.has(n), !!why(n), `${n}: ${on.has(n) ? `it is on card ${on.get(n)}, and in the list of those that are not` : 'where is it?'}`); } for (const [r, w] of LEFT_OUT) { assert.ok(made.some((n) => r.test(n)), `${r}: there is no such sound any more`); assert.ok(w.length > 20); }
  const src = fs.readdirSync(new URL('../web/src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => read(`web/src/${f}`)).join('\n'); const words = (re) => [...src.matchAll(re)].flatMap(([, x]) => [...x.matchAll(/'(\w+)'/g)].map(([, w]) => w)), touched = [...words(/\.ui\(([^;]*)/g), ...words(/\bTOUCH = (\{ hub.*)/g)]; for (const k of ['press', 'back', 'open', 'tab', 'no', 'cut', 'light', 'move']) assert.ok(touched.includes(k), `${k}: they are asked for like this`); assert.ok(!touched.includes('buy') && !src.includes("'u_buy'"), 'somebody asks for it now: it wants a card');
  const songs = all.filter((c) => c.song).map((c) => c.song), from = all.filter((c) => c.song).map((c) => `${c.song} ${c.step}`); assert.equal(new Set(from).size, from.length, 'the same piece, from the same place'); assert.deepEqual(Object.keys(SONGS).filter((k) => !songs.includes(k)), [], 'every piece of music has a card');
});
test('all the sounds: an instrument that has no card, because it is heard in the music, is really struck in one of the pieces that are filmed', () => {
  const knob = () => ({ value: 1, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }), struck = new Map(); let card = 0;
  const node = () => new Proxy({ connect: (n) => n, disconnect() {}, stop() {}, start() { const n = this.buffer.name; if (n) (struck.get(n) || struck.set(n, new Set()).get(n)).add(card); } }, { get: (t, k) => (k in t ? t[k] : (t[k] = knob())) }), c = new Proxy({ currentTime: 0, sampleRate: RATE, state: 'running', destination: node(), createBuffer: (ch, n, sr) => ({ duration: n / sr, getChannelData: () => new Float32Array(n) }) }, { get: (t, k) => t[k] ?? (/^create/.test(k) ? node : undefined) });
  const S = new Sound(); for (const n of made) S.buf[n] = [{ name: n, duration: 1.5 }]; S.ctx = c;
  for (const { n, song, heat, step, sec } of all.filter((x) => x.song)) { card = n; c.currentTime = 0; S.night = new S.night.constructor(S); S.wire(c, c.destination); S.want = S.song = song; S.heat = S.target = heat; S.next = 0.25; S.night.turn(null, song, 0.25, 0); S.step = step; for (let t = 0; t < sec - 0.6; t += 0.04) { c.currentTime = 0.25 + t; S.tickSong(); } } // what comes in its last moments goes away with it
  for (const { say, sec } of all.filter((x) => x.song)) { const l = stops(sec); assert.ok(l[0] === 0 && l.at(-1) > sec - 0.05 && Math.ceil(((0.25 + l.at(-1)) * RATE) / 128) * 128 < Math.round((0.25 + sec) * RATE), `${say}: a stop at the very end never comes, and the film is never made`); }
  const band = made.filter((n) => LEFT_OUT[0][0].test(n)); assert.ok(band.length > 40); assert.deepEqual(band.filter((n) => !struck.has(n)), []);
});
test('all the sounds: every moment of a fight that has a sound is on a card, or it is said on which card that sound is', () => {
  const main = read('web/src/main.js'), from = main.indexOf('  fightEvent(e) {'), loud = main.slice(from, main.indexOf('\n  }\n', from)).split(/\n {6}case '/).slice(1).filter((c) => /\bS\.(play|cheer)\(/.test(c)).map((c) => /^\w+/.exec(c)[0]), on = new Set(all.flatMap((c) => (c.act || []).flatMap(([, f]) => [...f.matchAll(/\bev"?: ?["'](\w+)["']/g)].map((m) => m[1]))));
  assert.ok(loud.length > 20 && loud.includes('ropes'), `${loud}`); for (const k of loud) { const s = SAME.find(([x]) => x.test(k)); assert.notEqual(on.has(k), !!s, `${k}: ${s ? 'it is on a card, and said to be on another' : 'where is it?'}`); if (s) assert.ok(all.some((c) => c.say === s[1]), `${k}: there is no «${s[1]}»`); } for (const [x] of SAME) assert.ok(loud.some((k) => x.test(k)), `${x}`);
});
test('all the sounds: the numbers go from one to the last, over both films; no name twice, and in the order in which the owner wants them', () => {
  assert.deepEqual(all.map((c) => c.n), all.map((_, i) => i + 1)); for (const f of FILM) { const l = cards(f); assert.ok(l.every((c) => c.of === l.at(-1).n)); }
  for (const k of ['say', 'when']) { const l = all.map((c) => plain(c[k])), twice = l.filter((x, i) => l.indexOf(x) !== i); if (k === 'say') assert.deepEqual(twice, []); }
  assert.deepEqual(FILMS.suoni.chapters.map(([t]) => t), ['I pugni', 'Difesa e passi', 'Il ring', 'Le mosse speciali', 'Il pubblico', 'La palestra', 'I menu e i premi', 'La musica', 'Un incontro intero']); assert.equal(all.filter((c) => c.sec === 10).length, 1); assert.equal(cards('suoni').at(-1).sec, 10, 'the fight is the last thing');
  const [first, last] = [WORDS.first.suoni, WORDS.last].map(([h, ...l]) => `${h}. ${l.join(' ')}`); assert.equal(first, 'Tutti i suoni del gioco. Ascolta prima con le cuffie, poi senza. Scrivimi i numeri che non ti piacciono, e perché: troppo forte, troppo piano, finto, fastidioso.'); assert.equal(last, 'Scrivimi i numeri. Se vanno bene tutti, scrivimi: tutti.');
});
test('all the sounds: the words are Italian and plain, for somebody who has never seen the code', () => {
  const code = made.filter((n) => n !== 'gong').map((n) => n.replace(/^[a-z]_/, '')).filter((n) => n.length > 2 && !['ooh', 'voce', 'foto', 'mani', 'fischio', 'gabbiano', 'mare', 'aria', 'fiato', 'cuore', 'fondo', 'archi', 'corni', 'ottoni', 'arco', 'salita'].includes(n));
  const words = [...all.flatMap((c) => [[c.say, 44], [c.when, 76], [c.chapter, 24]]), ...[...Object.values(WORDS.first), WORDS.last].flat().map((t) => [t, 120])];
  for (const [t, most] of words) {
    assert.ok(t.length <= most, `${t.length}: ${t}`); assert.doesNotMatch(t, /—|–|'|"|\.\.\.|_|\d/, t); assert.equal(t, t.trim()); assert.match(t, /^[\p{L}\p{P} ]+$/u);
    for (const w of plain(t).split(' ')) assert.ok(!code.includes(w) && !/^(the|and|with|hit|hits|jab|dodge|slip|parry|guard|round|rounds|ko|tko|combo|loop|audio|file|volume|effetti|sfx|mix|sample|click|tap|swipe|boss|finisher|power|play|stop|level|match|sparring|training|crowd|bell|drill|speed)$/.test(w), `${t}: ${w}`);
  }
  for (const c of all) { assert.match(c.say, /^\p{Lu}/u, c.say); assert.match(c.when, /^(\p{Ll}|\p{L}+: )/u, c.when); assert.doesNotMatch(c.say + c.when, /[.;]$/); }
});
test('all the sounds: the special moves are those of the game, one card for each family, with its call and its blow', () => {
  const chapter = cards('suoni').filter((c) => c.chapter === 'Le mosse speciali'), kinds = [...new Set(Object.keys(MOVES).map(familyOf))]; assert.equal(chapter.length, kinds.length + 1); assert.equal(chapter.at(-1).say, T.special);
  const quick = [], seen = kinds.map((k) => { const c = chapter.find((x) => Object.keys(MOVES).some((id) => familyOf(id) === k && x.when.startsWith(`${T.moves[id].name}:`))); assert.ok(c, k); const E = c.act.map(([t, f]) => [t, JSON.parse(/fightEvent\((.*)\);$/.exec(f)[1])]), id = E[0][1].move, l = asked(c).map(([n]) => n); assert.equal(familyOf(id), k); assert.ok(E.every(([, e]) => (e.ev === 'punch' ? e.who === 'p' : e.by === 'p') && (e.move === id || e.more)), `${id}: nobody else's blow`);
    assert.equal(E[0][1].ev, 'punch'); assert.equal(E.at(-1)[1].ev, 'hit'); assert.equal(E.filter(([, e]) => e.ev === 'hit').length, MOVES[id].blows?.length || 1, `${id}: all of its blows land`); assert.ok(E.at(-1)[0] > E[0][0] + 0.15, 'first the call'); const { hit } = said((m, p) => { p.grit = 90; if (MOVES[id].blows) { p.run = 1.2; p.runEnd = MOVES[id].ends[0]; } else { p.counter = 0.6; p.counterK = 1; p.after = MOVES[id].after[0]; p.loaded = 'LR'; } m.special(); }, { moves: [id] }).find(([, e]) => e.ev === 'punch')[1]; quick.push(E[0][1].hit / hit); assert.ok(l.filter((n) => n === l[0]).length === 1, `${id}: called once`); return l.join(' '); });
  assert.ok(new Set(seen).size === kinds.length, seen.join(' | ')); assert.ok(quick.every((x) => x < 1.001) && quick.filter((x) => Math.abs(x - 0.88) < 0.03).length >= 3, `as after a dodge that suits them, when they land an eighth sooner: ${quick}`); const sig = chapter.at(-1).act.map(([, f]) => /"ev":"(\w+)"/.exec(f)[1]); assert.deepEqual([...new Set(sig)], ['special', 'tapped', 'hit']);
  for (const c of cards('musiche').filter((x) => x.shot)) { const id = c.shot.save.finish, own = new Set(CUES[id].flat().map(([n]) => n)); assert.ok([...own].every((n) => c.hears.includes(n)), `${id}: ${[...own]}`); assert.equal(new Career({ read: () => ({ ...structuredClone(CAREER), ...structuredClone(c.shot.save) }), write() {} }).techniques.finish, id, 'he has bought it, and has it on'); }
});
test('all the sounds: how hard a blow lands the rules say, for the boxer whose career is shown: a full one is a full one, and each has the sound of its kind', () => {
  const E = (type, side) => said((m) => m.punch(type, side)).filter(([, e]) => e.ev === 'hit').map(([, e]) => e), [jab, straight, hook, upper, body] = [['straight', 'L'], ['straight', 'R'], ['hook', 'R'], ['upper', 'R'], ['body', 'L']].map(([t, s]) => { const l = E(t, s); assert.equal(l.length, 1, `${t} ${s} lands once`); return l[0]; });
  assert.deepEqual([jab, straight, hook, upper].map((e) => thump(e)), ['jab', 'heavy', 'hook', 'upper']); assert.equal(thump(body), 'body'); assert.ok(jab.power < straight.power && straight.power < hook.power && hook.power < upper.power); assert.ok(jab.power > 0.1 && upper.power < 1, 'neither a caress nor the last blow of a fight');
  const c = cards('suoni'); for (const [i, e] of [jab, straight, hook, upper, body].entries()) assert.ok(c[i].act[0][1].includes(JSON.stringify(e)), `${c[i].say}: it is that one`); assert.deepEqual(said((m) => m.punch('hook', 'R')), said((m) => m.punch('hook', 'R')), 'and always the same');
});
test('all the sounds: the volumes are those of the game on a new phone, what the table asks for by itself is written the same in the game, and nobody makes one sound louder than another', () => {
  const S = new Sound(), fresh = new Career({ read: () => null, write() {} }).s.set; for (const k of ['music', 'sfx', 'amb']) assert.ok(S.vol[k] === fresh[k] && fresh[k] === CAREER.set[k], k);
  const src = fs.readdirSync(new URL('../web/src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => read(`web/src/${f}`)).join('\n'), t = read('tools/listen.mjs'), direct = [...t.matchAll(/\bplay\("([^"]+)"\)/g)].map((m) => m[1]); assert.ok(direct.length >= 3); for (const x of direct) assert.ok(src.includes(`play(${x})`), x);
  for (const [, k] of t.matchAll(/\bact: ui\('(\w+)'\)/g)) assert.ok(src.includes(`'${k}'`) && made.includes(`u_${k}`), k);
  assert.doesNotMatch(t, /acompressor|alimiter|loudnorm|dynaudnorm|compand|\bmaster\(|\bmix\(/, 'one number for all of it, and nothing that squeezes'); assert.equal(t.match(/volume=/g).length, 1); assert.ok(String(join).includes(AAC.map((x) => `'${x}'`).join(', ')), 'and how high the crests come is tried with the AAC of the film');
  for (const c of all) assert.ok(!('gain' in c) && !('v' in c), `${c.say}: no volume of its own`);
});
test('all the sounds: on a tape every card has its own time, and nothing happens outside of it; the tapes of one film are not those of the other', () => {
  const ids = FILM.flatMap((f) => tapes(cards(f)).map((R) => R.shot.id)); assert.equal(new Set(ids).size, ids.length, `${ids}`);
  for (const f of FILM) for (const R of tapes(cards(f))) {
    let end = 0; for (const [n, t, sec] of R.at) { assert.ok(t >= end, `${n}`); assert.ok(Math.abs(t * FPS - Math.round(t * FPS)) < 1e-6, `${n}: on a picture`); end = t + sec; } assert.ok(R.shot.n >= Math.floor(end * FPS), R.shot.id); for (const [t, what] of R.shot.acts || []) { assert.ok(t >= -LEAD && t < end, `${R.shot.id}: ${t}`); new Function('g', 'm', 't', what); }
    if (R.shot.every) new Function('g', 'm', 't', R.shot.every); for (const [n, t, sec] of R.at) { const c = all.find((x) => x.n === n); if (c.on) for (const [s] of acts(c)) assert.ok(s >= 0 && s < sec, `${c.say}: ${s}`); }
  }
});
test('all the sounds: what is asked for at a certain second is taken from the tape where the recorder of the film has put it: not a moment of the card before, nor of the one after', async () => {
  // reel() of film.mjs, as it is, on a tape that only says where it has come to; two steps of the game for each picture, as in shoot.mjs
  let now = 0; const stops = [], heard = [], wait = (t) => new Promise((ok) => stops.push([t, ok])); class OfflineAudioContext { suspend(t) { return wait(t); } resume() { const [t, ok] = stops.shift(); now = t; ok(); } startRendering() { const [t, ok] = stops.shift(); now = t; ok(); return new Promise(() => {}); } get currentTime() { return now; } }
  const w = { OfflineAudioContext, performance, setTimeout, clearTimeout, document: { getAnimations: () => [] }, __own() {}, __dice() {}, __run: async () => { w.__each(); w.__each(); } }; w.window = w; vm.runInNewContext(`(${reel})()`, w); w.gong = { sound: { ctx: null, play: (n) => heard.push([n, now]) }, fightEvent() {}, gymEvent() {}, stage: null };
  const when = [0, 0.5, 1, 1.0333, 2.4], lead = LEAD * FPS; w.__reel.begin({ lead, n: 90, tail: 0, seed: 1, acts: when.map((t) => [t, src(`g.sound.play('${t}');`)]) }); for (let i = 0; i < lead + 90; i++) await w.__reel.next(false);
  assert.deepEqual(heard.map(([n, t]) => [+n, Math.round((t - 0.25) * FPS * 100) / 100]), when.map((t) => [t, spot(t)])); assert.deepEqual([...w.__reel.log].map(([k, n]) => [n, k + lead]), when.map((t) => [`~${t}`, spot(t)]), 'and in the list of what has been heard it is on the same picture');
});

const tone = (sec, peak, from = 0, all = sec) => { const o = new Float32Array(Math.round(all * RATE) * 2); for (let i = 0; i < sec * RATE; i++) { const v = peak * Math.sin(i * 0.05) * Math.exp((-i / RATE) * (5 / sec)); o[(i + Math.round(from * RATE)) * 2] = o[(i + Math.round(from * RATE)) * 2 + 1] = v; } return o; }, secs = (b) => b.length / 2 / RATE;
test('all the sounds: from a tape is taken what is heard, whole and as loud as it is, and a card that says nothing or is not over in time is a fault', () => {
  const c = { n: 1, say: 'x', on: 'ring' }, a = tone(0.4, 0.3, 1.2, 3), b = piece(c, a, 1, 2); let top = 0; for (const v of b) top = Math.max(top, Math.abs(v)); assert.ok(top > 0.28 && top <= 0.3, `${top}`); assert.ok(secs(b) < 0.5 && secs(b) > 0.35, `${secs(b)}`); assert.ok(Math.abs(b.at(-1)) < 1e-4 && Math.abs(b[0]) < db(-40), 'no click at its ends');
  assert.throws(() => piece(c, a, 0, 1), /nothing is heard/); assert.throws(() => piece(c, a, 1, 0.3), /goes on after/); const long = piece({ n: 2, say: 'y', on: 'ring', long: 1 }, tone(3, 0.3), 0, 2); assert.equal(secs(long), 1, 'what never ends is as long as it says, and goes away softly'); assert.ok(Math.abs(long.at(-1)) < 1e-3);
});
test('all the sounds: half a second before each, at least six tenths of silence after it, one after the other without a hole; what is shorter than half a second is heard twice, a second apart', () => {
  const hall = tone(0.2, 0.3, 0, 1.6), far = tone(1.4, 0.004, 0.2, 1.6), M = measure({ on: 'ring' }, hall.map((v, i) => v + far[i])); assert.ok(M.body < 0.2 && M.dur > 0.35 && M.dur < 1.2, `a blow with its echo: ${M.body}, ${M.dur}`); assert.equal(measure({ shot: {} }, hall).dur, 1.6);
  const L = lay([{ n: 7, dur: 0.2, body: 0.2 }, { n: 8, dur: 0.5, body: 0.5 }, { n: 9, dur: 2.01, body: 2 }, { n: 10, dur: 0.3, body: 0.3, live: 1 }]), [a, b, c, d] = L.list; let k = 4 * FPS; for (const x of L.list) { assert.equal(x.from, k); k += x.len; assert.equal(x.at[0] - x.from, BEFORE * FPS); assert.ok(x.from + x.len - (x.at[0] + x.long * FPS) >= AFTER * FPS - 1e-9); } assert.deepEqual(L.list.map((x) => x.n), [7, 8, 9, 10], 'and each keeps its number'); assert.equal(L.total, k + 4 * FPS); assert.deepEqual([BEFORE, AFTER, SHORT, AGAIN], [0.5, 0.6, 0.5, 1]);
  assert.deepEqual(a.at, [a.at[0], a.at[0] + FPS]); assert.equal(a.long, 1.2); for (const x of [b, c, d]) assert.equal(x.at.length, 1); assert.equal(c.long, 2.01);
  for (const x of L.list) { const l = Array.from({ length: x.len }, (_, i) => lit(x, i)); assert.equal(l[BEFORE * FPS - 1], 0, 'dark until it begins'); assert.ok(l[BEFORE * FPS] >= 1); assert.equal(l.at(-1), looks(x), 'all of it alight at the end'); assert.ok(l.every((v, i) => !i || v >= l[i - 1])); }
  const o = tone(0.2, 1, a.at[0] / FPS, 10), w = shape(o, a); assert.ok(w[0] > 0.9 && w.at(-1) === 0); assert.ok(shape(o.map((v) => v * 0.1), a)[0] < w[0] - 0.3, 'a soft one is drawn low'); assert.equal(MOST, 180);
});
