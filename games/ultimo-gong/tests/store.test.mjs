// The material for Google Play (store/): what the texts say is what the game does today, counted from its code and never by hand; and the drafts of the answers show where in the code each one can be seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ALL, foe, FOES } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { STOPS } from '../web/src/world.js';
import { DRILLS, GEAR, Career, repair, VERSION } from '../web/src/career.js';
import { MOVES, FINISHERS } from '../web/src/specials.js';
import { PUNCH } from '../web/src/moves.js';
import { Match, playerSpec } from '../web/src/sim.js';
import { ECO } from '../web/src/economy.js';
import { ACCOUNTS, SERVER } from '../web/src/netcfg.js';
import { CODE, newCode } from '../web/src/net.js';
import { T } from '../web/src/text.js';
import { header, IMAGES, LANGS, off, TEXTS } from '../tools/store_rules.mjs';
import { missing } from '../tools/ready.mjs';
import { at, BEAT, CARDS, CUTS, END, FPS, LINES, MUSIC, plan, SHOTS } from '../tools/film_shots.mjs';
import { large, mix, onset, print, RATE, shots } from '../tools/film.mjs';
import { CAREER } from '../tools/shoot.mjs';

const ROOT = new URL('../', import.meta.url), P = 'store/play', read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), there = (f) => fs.existsSync(new URL(f, ROOT)), text = (l, k) => read(`${P}/${l}/${k}.txt`);
/** The numbers from two up written in letters, in the two languages: { word: number }. «Un» and «one» are left out, they are ordinary words too. In a text «sei» is always six: whoever needs the verb says it in another way. */
const IT = 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici diciassette diciotto diciannove'.split(' '), TENS = 'venti trenta quaranta cinquanta sessanta settanta ottanta novanta'.split(' '), EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TIES = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const it = (n) => (n < 20 ? IT[n] : n < 100 ? (/[18]$/.test(n) ? TENS[Math.floor(n / 10) - 2].slice(0, -1) : TENS[Math.floor(n / 10) - 2]) + (n % 10 ? IT[n % 10] : '') : n < 1000 ? (n < 200 ? '' : IT[Math.floor(n / 100)]) + 'cento' + (n % 100 ? it(n % 100) : '') : (n < 2000 ? 'mille' : it(Math.floor(n / 1000)) + 'mila') + (n % 1000 ? it(n % 1000) : '')), en = (n) => (n < 20 ? EN[n] : TIES[Math.floor(n / 10) - 2] + (n % 10 ? `-${EN[n % 10]}` : ''));
const N = { ...Object.fromEntries(Array.from({ length: 9998 }, (_, i) => [it(i + 2), i + 2])), ...Object.fromEntries(Array.from({ length: 98 }, (_, i) => [en(i + 2), i + 2])) }; for (const w of Object.keys(N)) for (const o of [w.replace(/(?<=.)tre$/, 'tré'), w.replace('centoo', 'cento')]) N[o] ??= N[w];
/** A quantity that nobody can count: it is never true. */
for (const w of 'decina decine dozzina dozzine ventina ventine trentina cinquantina centinaio centinaia migliaio migliaia milione milioni miliardi infiniti infinite innumerevoli tantissimi tantissime dozen dozens hundred hundreds thousand thousands million millions billion billions countless endless infinite unlimited'.split(' ')) N[w] = -1;
const value = (w) => { const k = w.toLowerCase().replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ''); return Object.hasOwn(N, k) ? N[k] : k ? Number(k) : NaN; };
/** What can be worn and seen: «without socks» and «without a band» are choices, not pieces. */
const PIECES = GEAR.filter((g) => !/_none$/.test(g.id)).length, FIGHTS = DIVISIONS.reduce((n, d) => n + d.fights.length, 0), CUPS = STOPS.filter((p) => p.kind === 'cup').length, LETTERS = +/\{(\d+)\}\$$/.exec(CODE.source)[1];
/** Every number of the texts: the words around it, what it has to be, and true if it may also not be there (the line of a switch). */
const CLAIMS = {
  it: [[/(\S+) divisioni/gi, DIVISIONS.length], [/(\S+) incontri/gi, FIGHTS], [/(\S+) tornei/gi, CUPS], [/(\S+) pugili inventati/gi, ALL.length], [/(\S+) esercizi/gi, DRILLS.length], [/(\S+) mosse speciali/gi, Object.keys(MOVES).length], [/(\S+) colpi finali/gi, Object.keys(FINISHERS).length], [/(\S+) pezzi/gi, PIECES], [/(\S+) potenziamenti/gi, ECO.boosts.most], [/fissi sono (\S+),/gi, 2], [/(\S+) pollici/gi, 2], [/(\S+) lettere/gi, LETTERS, true], [/(\S+) pugili(?! inventati)/gi, ALL.length, true]],
  en: [[/(\S+) divisions/gi, DIVISIONS.length], [/(\S+) fights/gi, FIGHTS], [/(\S+) knockout tournaments/gi, CUPS], [/(\S+) boxers invented/gi, ALL.length], [/(\S+) exercises/gi, DRILLS.length], [/(\S+) special moves/gi, Object.keys(MOVES).length], [/(\S+) finishers/gi, Object.keys(FINISHERS).length], [/(\S+) pieces of gear/gi, PIECES], [/(\S+) boosts/gi, ECO.boosts.most], [/only (\S+) fixed buttons/gi, 2], [/(\S+) thumbs/gi, 2], [/(\S+) letters/gi, LETTERS, true], [/(\S+) boxers(?! invented)/gi, ALL.length, true]],
};
/** Words that may stand before one of those things without saying how many there are. */
const LOOSE = { it: ['di', 'i', 'gli', 'le', 'tuoi', 'a'], en: ['your', 'the', 'live', 'of', 'friend'] }; // «your friend fights it»: a verb
/** The lines that are there or not according to a switch. on: whether the version of today has it; says: what a line without its bracket would be saying. */
const ads = /^oath\.admob\.app=ca-app-pub-\d{16}~\d{10}\s*$/m.test(read('android/gradle.properties'));
const SWITCHES = [['[SE LE PUBBLICITÀ SONO ACCESE]', '[IF ADS ARE ON]', ads, /annunci|pubblicit|\bads?\b|advert/i], ['[SE GLI ACQUISTI SONO ACCESI]', '[IF PURCHASES ARE ON]', ACCOUNTS && !!SERVER, /soldi veri|real money/i], ['[SE LE SFIDE DAL VIVO SONO ACCESE]', '[IF LIVE FIGHTS ARE ON]', !!SERVER, /dal vivo|\blive\b/i]];

test('the texts are there in the two languages, none is empty or too long, and no line of one is missing in the other', () => {
  for (const l of LANGS) for (const [k, most] of Object.entries(TEXTS)) { const t = text(l, k).trim(), n = [...t].length; assert.ok(n > 0 && n <= most, `${l}/${k}: ${n} letters, ${most} at most`); if (k !== 'full') assert.ok(!t.includes('\n'), `${l}/${k} is one line`); }
  const lines = (l) => text(l, 'full').trim().split('\n').filter((x) => x.trim() && !/^Please note: /.test(x)); assert.equal(lines('it').length, lines('en').length);
});

/** What a text says of quantities and nobody can count: a number, in figures or in letters, that is not the one of the game or that none of CLAIMS knows; and any other word before the things that are counted. */
const uncounted = (l, was) => {
  let t = was.replace(/\b3D\b/g, ''); const out = []; for (const [re, want] of CLAIMS[l]) for (const m of t.matchAll(re)) { const n = value(m[1]); if (Number.isNaN(n)) { if (!LOOSE[l].includes(m[1].toLowerCase())) out.push(m[0]); continue; } if (n !== want) out.push(`${m[0]}: ${want}`); t = t.replace(m[0], m[0].replace(m[1], '')); }
  return out.concat((t.match(/[\p{L}\d][\p{L}\d-]*/gu) || []).filter((w) => /\d/.test(w) || !Number.isNaN(value(w))));
};
test('every number of the texts is the one of the game', () => {
  assert.equal(newCode().length, LETTERS); for (const [w, n] of [['due', 2], ['ventuno', 21], ['ventotto', 28], ['trentaquattro', 34], ['sessantatré', 63], ['ottantuno', 81], ['cento', 100], ['centoventi', 120], ['centottanta', 180], ['duecento', 200], ['mille', 1000], ['duemila', 2000], ['Forty', 40], ['eighty-one', 81], ['«Tredici', 13], ['Decine', -1], ['thousands,', -1], ['81', 81]]) assert.equal(value(w), n, w);
  for (const l of LANGS) { for (const [re, , may] of CLAIMS[l]) if (!may) assert.match(text(l, 'full'), new RegExp(re.source, 'i'), `${l}: ${re} is said`); for (const k of Object.keys(TEXTS)) assert.deepEqual(uncounted(l, text(l, k)), [], `${l}/${k}`); }
  for (const [l, t] of [['it', 'Venti divisioni'], ['it', 'Tredici esercizi'], ['it', 'Decine di tornei'], ['it', 'Quattro finali diversi'], ['it', 'un codice di nove lettere'], ['it', 'Corretti 34 errori.'], ['it', 'Molti tornei'], ['it', 'migliaia di giocatori'], ['en', 'Forty knockout tournaments'], ['en', 'many fights'], ['en', 'thousands of opponents'], ['en', 'a code of four letters']]) assert.equal(uncounted(l, t).length, 1, t);
  assert.equal(new Set(DIVISIONS.flatMap((d) => d.fights)).size, FIGHTS, 'no fight is counted twice'); assert.equal(FIGHTS, FOES.length + STOPS.filter((p) => p.kind !== 'gym' && !['it-bout', 'it-title'].includes(p.id)).length, 'the nine at home, and every stop where one fights');
});

/** Praise that nobody has given; what the game does not have, or not yet: take a line away the day it is there; people, makers, bodies and games that exist. The words that also mean something else (rival, title, twins) are not here. */
const FALSE = [/\bpiù (?:scaricat|giocat|amat|bell|famos|realistic|vendut|vot)\w+/i, /\bpremiat[oaie]\b|pluripremiat|acclamat|\bcritica\b|popolar\w+|imperdibil|\bmost (?:downloaded|played|loved|popular|realistic)\b|\btop[- ]?(?:rated|chart|selling)|\baward|acclaimed|\bcritics\b|\bpopular\b|\bmust[- ](?:have|play)\b|\bultimate\b/i,
  /classific|leaderboard|\branking|\bonline\b|giocatori (?:da|di) tutto|\bplayers\b|\bmultiplayer\b/i, /cammin\w+[^.\n]{0,25}\bring\b|\bwalk\w*[^.\n]{0,25}\bring\b|\bring[- ]?walk/i,
  /\b(?:Tyson|Mayweather|Pacquiao|Foreman|Frazier|Marciano|Holyfield|Klitschko|Canelo|Usyk|Golovkin|Benvenuti|Carnera|Balboa|Rocky|Creed)\b|(?<!\p{L})Ali(?!\p{L})/u, /leone 1947|yokkao|venum|everlast|adidas|\bnike\b|cleto reyes|fairtex|hayabusa|under armour/i, /\b(?:WBA|WBC|WBO|IBF|UFC)\b|olimpi(?:ad|c)|olympic/i, /punch[- ]?out|fight night|street fighter|mortal kombat|real boxing/i], untrue = (t) => FALSE.flatMap((re) => t.match(re)?.[0] ?? []);
test('what is not to be said is not said', () => {
  for (const l of LANGS) for (const k of Object.keys(TEXTS)) { const t = text(l, k); assert.doesNotMatch(t, /BOXING CHAMPION/i); assert.doesNotMatch(t, /Ultimo Gong/, 'the old name'); assert.doesNotMatch(t, /€|\$|\beuro\b/i); assert.doesNotMatch(t, /\bpresto\b|\bsoon\b|in arrivo|coming/i); assert.doesNotMatch(t, /cronist|commentary|commentator|arbitr|referee/i, 'there is none'); assert.doesNotMatch(t, /\bbest\b|\bmiglior|number (1|one)|numero (1|uno)|#1|\bnew\b|\bnuov[oaie]\b/i); assert.doesNotMatch(t, /—|–|undefined|null/); }
  for (const l of LANGS) assert.doesNotMatch(text(l, 'title') + text(l, 'short'), /gratis|gratuit|\bfree\b/i);
  for (const l of LANGS) for (const k of Object.keys(TEXTS)) assert.deepEqual(untrue(text(l, k)), [], `${l}/${k}`);
  for (const t of ['Combatti come Mike Tyson', 'Il gioco più scaricato, premiato dalla critica', 'top rated, award-winning', 'Classifiche mondiali con migliaia di giocatori online', 'World leaderboards with thousands of players', 'I pugili entrano camminando sul ring', 'The boxers walk to the ring', 'Il più realistico', 'i guantoni Everlast', 'the WBC title', 'Fight like Ali']) assert.ok(untrue(t).length, t); for (const t of ['Alì il fornaio', 'a rival for every title', 'the twins of the harbour', 'Più avanti trovi un’altra palestra', 'you walk by the sea']) assert.deepEqual(untrue(t), [], t);
});

test('the English page says that the game is in Italian, as long as it is', () => { if (/<html[^>]*\blang="it"/.test(read('web/index.html'))) { assert.match(text('en', 'full'), /in Italian only/); assert.match(text('en', 'short'), /Italian/); } });

test('what depends on a switch stands in brackets, or is not there, while the switch is off; and the blood is off in the apps, as it is said', () => {
  for (const [i, l] of LANGS.entries()) { const L = text(l, 'full').split('\n'); for (const s of SWITCHES) { const own = L.filter((x) => x.startsWith(s[i])); assert.ok(own.length <= 1, s[i]); if (!s[2]) for (const x of L) if (!x.startsWith('[')) assert.doesNotMatch(x, s[3], `${l}: ${x}`); } for (const x of L) if (/\[/.test(x)) assert.ok(SWITCHES.some((s) => x.startsWith(`${s[i]} `)), x); }
  assert.match(text('it', 'full'), /il sangue è spento/); assert.match(text('en', 'full'), /blood is off/); assert.match(read('android/app/src/main/kotlin/oath/ring/Host.kt'), /mapOf\("blood" to false\)/); assert.match(read('ios/UltimoGong/Shell.swift'), /defaults = \["blood": false\]/);
  if (LANGS.some((l) => /\[(SE|IF) /.test(text(l, 'full')))) assert.ok(missing().length, 'a page with brackets is not ready, and the tool has to say so');
});

test('the career of the pictures is an ordinary one: the game takes it as it is, and it says what the pictures need', () => {
  const s = JSON.parse(read('store/career.json')); assert.equal(s.v, VERSION); assert.deepEqual(JSON.parse(JSON.stringify(repair(s))), s, 'nothing of it had to be mended'); assert.equal(s.name, 'Nino Ferraro'); assert.equal(s.beaten.length, 6); assert.ok(s.won.includes('it-cup')); assert.equal(s.rec.w, 12); assert.equal(s.set.blood, false); assert.equal(s.set.quality, 2);
  const c = new Career({ read: () => s, write: () => true }); assert.ok(c.started); assert.ok(new Set(Object.values(s.gear).map((id) => GEAR.find((g) => g.id === id).rarity)).size > 1, 'mixed gear');
});

test('the pictures that are there have the size, the colours and the weight that Google asks for; those that are not there are told by ready.mjs', () => {
  for (const [k, R] of Object.entries(IMAGES)) for (const f of R.files) { const at = `${P}/img/${f}`; if (!there(at)) continue; assert.equal(off(header(fs.readFileSync(new URL(at, ROOT))), R), '', `${k}: ${f}`); }
  const png = (w, h, type, bytes) => ({ w, h, type, bytes }); assert.equal(off(png(1080, 1920, 2, 1e6), IMAGES.phone), ''); assert.match(off(png(1080, 2340, 2, 1e6), IMAGES.phone), /1080x2340/); assert.match(off(png(1080, 1920, 6, 1e6), IMAGES.phone), /trasparenz/); assert.match(off(png(1080, 1920, 2, 9e6), IMAGES.phone), /pesa/); assert.match(off(png(512, 512, 2, 1e4), IMAGES.icon), /32 bit/); assert.match(off(null, IMAGES.icon), /PNG/);
});

test('the answers are drafts, and each one names the place in the code where it can be seen', () => {
  const t = read(`${P}/risposte.md`), rows = t.split('\n').filter((x) => x.startsWith('| ') && !/^\| ?-/.test(x)); assert.match(t.split('\n')[0], /Bozz/); assert.match(t, /la conferma chi pubblica/); let n = 0;
  for (const r of rows) { const c = r.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim()); if (c.at(-1) === 'Dove si vede') continue; const seen = [...c.at(-1).matchAll(/`([\w./-]+\.[a-z]+)`(?:: `([^`]+)`)?/g)]; assert.ok(seen.length, `nobody can check this answer: ${r}`); for (const [, f, needle] of seen) { n++; assert.ok(there(f), `${f} is not there`); if (needle) assert.ok(read(f).includes(needle), `${f} does not say «${needle}»`); } }
  assert.ok(n > 20); assert.doesNotMatch(t, /—|–/); assert.match(read('docs/NEGOZI.md'), /store\/play\/risposte\.md/);
});

test('the answers that, wrong, get an app taken away do not change by mistake: no children, and yes to what is seen, bought and collected', () => {
  const t = read(`${P}/risposte.md`), rows = t.split('\n').filter((x) => x.startsWith('| ')).map((r) => r.split(/(?<!\\)\|/).slice(1, -1).map((x) => x.trim())), young = +/\d+/.exec(T.privacy.age.bands.child)[0], yes = /^sì$|Risposta prudente: sì$/;
  for (const [what, at, is, times = 1] of [['Violenza', 1, /^\*\*Sì\*\*/], ['Sangue', 1, /^\*\*Sì, si può accendere\.\*\*.*Rispondi che c'è$/], ['Acquisti con soldi veri', 1, ACCOUNTS && SERVER ? /^\*\*Sì\*\*/ : /\*\*Sì\*\* se/], ['Chi gioca può incontrare altri o parlarci', 1, SERVER ? /^\*\*Sì\*\*/ : /\*\*Sì\*\* se/], ['ID dispositivo o altri ID', 2, yes, 3], ['Posizione approssimativa', 2, yes], ["Interazioni con l'app", 2, yes], ['Cronologia acquisti', 2, yes], ['Nome o soprannome', 2, yes], ['Annunci', 1, /^sì/], ['ID pubblicità', 1, /^sì/], ['Pubblico', 1, new RegExp(`^nessuna fascia sotto i 13 anni\\. .*sotto i ${young} anni non mostra annunci`)]]) {
    const l = rows.filter((r) => r[0] === what); assert.equal(l.length, times, what); for (const r of l) assert.match(r[at], is, what);
  }
  for (const [all, n] of t.matchAll(/(\d+)(?: anni| e oltre)/g)) assert.ok([13, young, 18].includes(+n), `${all}: under thirteen it would be a game for children, and the game asks at ${young}`);
});

// ---- the promotional film (tools/film.mjs): what it shows and what it says are tables, looked at here without a browser ----
const Later = (async () => {}).constructor; // a function that waits, from its text
test('the film: every cut falls on a step of the music, no shot is too short or too long, and both cuts last as long, and are as large, as the shops want', () => {
  assert.equal(FPS, 30); assert.equal(BEAT, 60 / +/lobby: \{ dq: (\d+)/.exec(read('web/src/lobbysound.js'))[1] / 2, 'the step of the hall'); assert.deepEqual(Object.keys(CUTS), ['wide', 'tall']); assert.deepEqual(CUTS.wide.size, [1920, 1080]); assert.deepEqual(CUTS.tall.size, [1080, 1920]); assert.deepEqual(CUTS.tall.trim, [886, 1920]);
  for (const [cut, C] of Object.entries(CUTS)) {
    const P = plan(cut), sec = at(END) / FPS; assert.deepEqual(C.view.map((x) => x * C.scale), C.size, 'a dot of the film is a dot of the screen'); assert.ok(sec >= 25 && sec <= 30, `${cut}: ${sec} s`); assert.equal(P[0].from, 0); assert.equal(new Set(P.map((S) => S.id)).size, P.length);
    for (const [i, S] of P.entries()) { assert.equal(S.from + S.n, P[i + 1]?.from ?? at(END), `${S.id}: the next one begins where it ends`); assert.equal(S.beat % 1, 0, S.id); assert.ok(S.n / FPS >= 0.8 && S.n / FPS <= 3, `${S.id}: ${(S.n / FPS).toFixed(2)} s`); for (const b of S.lands || []) assert.ok(b >= 0 && b <= S.to - S.beat, `${S.id}: a blow outside of it`); for (const [b, ev] of S.sees || []) assert.ok(b >= 0 && b <= S.to - S.beat && ev, `${S.id}: ${ev} outside of it`); if (S.then) new Later('g', 'm', S.then); for (const [t, what] of S.acts || []) { assert.ok(t >= -(S.lead ?? 0.6) && t < S.n / FPS, `${S.id}: ${what}`); new Function('g', 'm', 't', what); for (const [, type] of what.matchAll(/unch\((?:m\.f, )?'(\w+)', '[LR]'/g)) assert.ok(PUNCH[type], `${S.id}: there is no punch called ${type}`); } }
    assert.ok((P[0].lands || [])[0] * BEAT < 2 && P[0].fight, 'it begins with a blow, not with a logo'); assert.equal(P.at(-1).id, 'logo'); assert.ok(P.at(-1).n / FPS > 2);
  }
  const where = SHOTS.map((S) => S.fight || S.night).filter(Boolean); for (const id of where) assert.ok(STOPS.some((p) => p.id === id) || FOES.some((f) => f.id === id), `${id}: nobody fights there`); assert.ok(new Set(where).size >= 4, 'different boxers and halls');
  for (const S of SHOTS) { if (S.drill) { const [k, l] = S.drill.split(':'); assert.ok(DRILLS.includes(k) && +l <= new Career({ read: () => structuredClone({ ...CAREER, ...S.save }), write() {} }).top(k), `${S.drill}: this career may not choose it`); } const set = { ...CAREER.set, ...S.save?.set }; assert.notEqual(set.blood, true, 'the blood is off, as in the apps'); assert.equal(set.quality, 2, 'the best picture that the game has'); }
  assert.ok(MUSIC.from < 2 && MUSIC.from + (MUSIC.last * BEAT) / 3 < at(END) / FPS - 2, 'the last chord has the time to die away');
});
test('the film: he goes down, and what the fingers do is enough: he gets up at eight, on the step where the film has it', () => {
  for (const cut of Object.keys(CUTS)) {
    const S = plan(cut).find((x) => x.id === 'count'), lead = Math.round(S.lead * FPS), A = S.acts.map(([t, f]) => [t, new Function('g', 'm', 't', f)]), up = [], m = new Match({ player: playerSpec({ power: 3, speed: 3, wind: 3, chin: 3 }), foe: foe('baobab'), seed: 5 });
    m.start(); m.phase = 'fight'; m.knockdown(m.p, { type: 'straight', side: 'L', power: 1 }, false); while (m.count.n < 6) m.step(); m.drain();
    for (let i = 1; i <= (lead + S.n) * 2; i++) { const t = i / 60 - lead / FPS; while (A.length && A[0][0] <= t + 1e-6) A.shift()[1](null, m, t); m.step(); m.step(); for (const e of m.drain()) if (e.ev === 'getup') up.push([e.n, Math.ceil(i / 2) - 1 - lead]); }
    assert.equal(up.length, 1, `${cut}: he stays there, with ${m.count?.fill.toFixed(2)} of what it takes`); assert.equal(up[0][0], 8, cut); assert.ok(Math.abs(up[0][1] - (at(S.beat + S.sees[0][0]) - S.from)) <= 1, `${cut}: on picture ${up[0][1]}`);
  }
});
test('the film: its words are the same in the two languages, short, never two at a time, and every number is counted from the code', () => {
  assert.deepEqual(Object.keys(LINES), LANGS); for (const [i, q] of CARDS.entries()) { assert.ok((at(q.to) - at(q.from)) / FPS >= 0.75, `${q.id}: nobody has the time to read it`); assert.ok(q.to <= END && q.from >= (CARDS[i - 1]?.to ?? 0), `${q.id}: over another one`); }
  for (const l of LANGS) {
    assert.deepEqual(Object.keys(LINES[l]), CARDS.map((q) => q.id), l);
    for (const [k, w] of Object.entries(LINES[l])) { const t = w.join(' ').replaceAll('|', ' '); assert.deepEqual(uncounted(l, t), [], `${l}/${k}`); assert.deepEqual(untrue(t), [], `${l}/${k}`); assert.ok(t.length <= 50, t); assert.equal(w.length > 1, /^\d/.test(t), 'a number stands by itself'); assert.doesNotMatch(t, /—|–|€|\$|gratis|\bfree\b|miglior|\bbest\b|\bnew\b|nuov|presto|soon|disponibil|available|google|apple|\bstore\b|\bplay\b|\banni\b|\byears\b|\blive\b|dal vivo|gemm|\bgems?\b|annunci|pubblicit|\bads?\b/i, `${l}/${k}`); }
  }
  for (const [k, n] of [['divisions', DIVISIONS.length], ['bouts', FIGHTS], ['boxers', ALL.length], ['moves', Object.keys(MOVES).length]]) for (const l of LANGS) assert.equal(+LINES[l][k][0], n, `${l}/${k}`);
});
test('the film: the sound has the clock of the pictures: a blow is heard on the picture where it lands, what came before the cut is not heard, the music steps back and comes again, and at the end nothing is cut', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-')), lead = 18, sec = 4, M = { gain: 0, duck: 6, fade: 0.5 }, at0 = (t) => Math.round(t * RATE) * 2, top = (a, t0, t1) => { let m = 0; for (let i = at0(t0); i < at0(t1); i++) m = Math.max(m, Math.abs(a[i])); return m; };
  const S = [['a', 0, 32], ['b', 60, 8]].map(([id, from, blow]) => {
    const n = 60, d = path.join(dir, id), o = new Float32Array(Math.round(((lead + n) / FPS + 1) * RATE) * 2); fs.mkdirSync(d);
    for (const k of [-10, blow]) for (let i = 0; i < 9600; i++) for (const c of [0, 1]) o[at0((lead + k) / FPS) + i * 2 + c] += 0.6 * Math.exp(-i / 2000) * Math.sin(i * 0.05);
    fs.writeFileSync(path.join(d, 'sound.f32'), Buffer.from(o.buffer)); return { id, from, n, blow, lead, tail: 1, dir: d, log: [[-10, 'hit', []], [blow, 'hit', []]] };
  });
  try {
    const song = Float32Array.from({ length: sec * RATE * 2 }, (_, i) => 0.1 * Math.sin((i >> 1) * 0.3)), bare = mix(S, new Float32Array(song.length), sec, M), full = mix(S, song, sec, M), under = full.map((x, i) => x - bare[i]);
    for (const q of S) { const t = (q.from + q.blow) / FPS; assert.ok(Math.abs(onset(bare, t)) < 0.005 && Math.abs(onset(full, t)) < 0.005, `${q.id}: ${onset(full, t)} s late`); assert.ok(top(under, t + 0.01, t + 0.03) < 0.06, 'the music is lower under it'); assert.ok(top(under, t - 0.1, t - 0.02) > 0.09 && top(under, t + 0.9, t + 1) > 0.09, 'and as before a moment later'); }
    assert.ok(top(bare, 1.65, 1.8) < 0.01, 'what happened before the cut stays there'); assert.ok(top(full, sec - 0.002, sec) < 0.001 && top(full, sec - 0.6, sec - 0.5) > 0.09, 'it dies away');
  } finally { fs.rmSync(dir, { recursive: true }); }
});
const film = (...words) => { const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/film.mjs', import.meta.url)), ...words], { encoding: 'utf8' }); return { code: r.status, said: r.stdout + r.stderr }; };
test('the film: a shot made on another computer is good wherever its folder is put, one that is not whole or of another version is not, and joining draws nothing: it says what is missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-')), one = (at, draft = true) => shots(path.join(dir, at), 'wide', draft).all.find((S) => S.id === 'rope');
  try {
    const S = one('there'); assert.equal(S.lacks(), 'not there'); fs.mkdirSync(S.dir, { recursive: true }); fs.writeFileSync(path.join(S.dir, 'key'), S.key); for (let i = 1; i < S.n; i++) fs.writeFileSync(path.join(S.dir, print(i)), ''); assert.equal(S.lacks(), `${S.n - 1} pictures of ${S.n}`);
    fs.writeFileSync(path.join(S.dir, print(0)), ''); assert.equal(S.lacks(), 'without its sound'); fs.writeFileSync(path.join(S.dir, 'shot.json'), '{}'); assert.equal(S.lacks(), ''); assert.ok(S.whole());
    const T = one('here/another'); assert.ok(!T.whole()); fs.cpSync(S.dir, T.dir, { recursive: true }); assert.ok(T.whole(), 'the same folder in another place'); assert.notEqual(one('here/another', false).key, S.key, 'a small one is not a good one');
    const r = film(path.join(dir, 'here/another'), 'wide', 'draft', 'join'); assert.equal(r.code, 1, r.said); assert.match(r.said, new RegExp(`${SHOTS.length - 1} of ${SHOTS.length} shots cannot be`)); assert.match(r.said, /hook \(not there\)/); assert.doesNotMatch(r.said, /\brope\b/); assert.deepEqual(fs.readdirSync(path.join(dir, 'here/another')), ['wide-draft'], 'and nothing has been made');
    fs.writeFileSync(path.join(T.dir, 'key'), 'of before'); assert.equal(T.lacks(), 'of another version');
  } finally { fs.rmSync(dir, { recursive: true }); }
  const jpg = (w, h) => Buffer.from([255, 216, 255, 224, 0, 4, 1, 2, 255, 192, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 17, 0, 255, 217]); assert.deepEqual(large(jpg(1920, 1080)), [1920, 1080]); assert.deepEqual(large(Buffer.from('not a picture at all')), [0, 0]);
});
const YML = new URL('../../../.github/workflows/oath-film.yml', import.meta.url);
test('the film: the machines of GitHub ask the tool which shots there are, join every cut in every language, and have the time to say what went wrong', { skip: !fs.existsSync(YML) }, () => {
  const y = fs.readFileSync(YML, 'utf8'), list = film('list'), [shot, join] = [/\n  shot:\n[^]*?(?=\n  join:\n)/, /\n  join:\n[^]*/].map((r) => r.exec(y)[0]), [limit, before] = [0, 1].map((k) => (j) => +[...j.matchAll(/timeout-minutes: (\d+)/g)][k][1]), each = (j) => +/timeout -k 60 (\d+)m node tools\/film\.mjs /.exec(j)[1] + 1;
  assert.equal(list.code, 0, list.said); assert.deepEqual(JSON.parse(list.said), { cut: Object.keys(CUTS), shot: SHOTS.map((S) => S.id) }); assert.match(y, /draw=\$\(node tools\/film\.mjs list /); assert.match(shot, /matrix: \$\{\{ fromJSON\(needs\.list\.outputs\.draw\) \}\}/);
  assert.match(y, /^  SIZE: (good|draft)\b/m); assert.ok(join.includes(`for cut in ${Object.keys(CUTS).join(' ')}; do for words in ${LANGS.join(' ')}; do`));
  assert.ok(limit(shot) > before(shot) + 2 * each(shot), 'two tries and what comes before them'); assert.ok(limit(join) > before(join) + Object.keys(CUTS).length * LANGS.length * each(join), 'all the films'); assert.equal(y.match(/contents: write/g).length, 1); assert.ok(join.includes('contents: write')); assert.doesNotMatch(y, /gh release|pages|--latest/);
});
const TAKE = new URL('../../../.github/workflows/oath-store.yml', import.meta.url);
test('the pictures of the store: a machine of GitHub for every kind that the tool knows, two tries each, and a draft that nobody else sees', { skip: !fs.existsSync(TAKE) }, () => {
  const y = fs.readFileSync(TAKE, 'utf8'), [take, draft] = y.split(/\n  draft:\n/), num = (r) => +r.exec(take)[1], kinds = Object.keys(IMAGES).filter((k) => k !== 'icon').sort(); assert.deepEqual(/^ +kind: \[(.+)\]$/m.exec(take)[1].split(', ').sort(), kinds);
  assert.ok(num(/timeout-minutes: (\d+)\n    strategy/) > num(/      - name: Playwright[^]*?timeout-minutes: (\d+)/) + 2 * (num(/timeout -k 60 (\d+)m node tools\/store_shots\.mjs/) + 1), 'two tries and what comes before them');
  assert.deepEqual([...new Set([...y.matchAll(/runs-on: (.+)/g)].map((m) => m[1]))], ['ubuntu-24.04']); assert.ok(!take.includes('contents: write') && draft.includes('contents: write')); assert.doesNotMatch(y, /secrets\.|continue-on-error|gh release|--latest/); assert.match(y, /paths: \['\.github\/workflows\/oath-store\.yml'\]/);
});
