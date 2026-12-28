// The material for Google Play (store/): what the texts say is what the game does today, counted from its code and never by hand; and the drafts of the answers show where in the code each one can be seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL, FOES } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { STOPS } from '../web/src/world.js';
import { DRILLS, GEAR, Career, repair, VERSION } from '../web/src/career.js';
import { MOVES, FINISHERS } from '../web/src/specials.js';
import { ECO } from '../web/src/economy.js';
import { ACCOUNTS, SERVER } from '../web/src/netcfg.js';
import { header, IMAGES, LANGS, off, TEXTS } from '../tools/store_rules.mjs';
import { missing } from '../tools/ready.mjs';

const ROOT = new URL('../', import.meta.url), P = 'store/play', read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), there = (f) => fs.existsSync(new URL(f, ROOT)), text = (l, k) => read(`${P}/${l}/${k}.txt`);
const N = { due: 2, two: 2, tre: 3, three: 3, quattro: 4, four: 4, cinque: 5, five: 5, sei: 6, six: 6, sette: 7, seven: 7, otto: 8, eight: 8, nove: 9, nine: 9, dieci: 10, ten: 10, undici: 11, eleven: 11, dodici: 12, twelve: 12 }, value = (w) => N[w.toLowerCase()] ?? Number(w);
/** What can be worn and seen: «without socks» and «without a band» are choices, not pieces. */
const PIECES = GEAR.filter((g) => !/_none$/.test(g.id)).length, FIGHTS = DIVISIONS.reduce((n, d) => n + d.fights.length, 0), CUPS = STOPS.filter((p) => p.kind === 'cup').length;
/** Every number of the texts: the words around it, and what it has to be. */
const CLAIMS = {
  it: [[/(\S+) divisioni/gi, DIVISIONS.length], [/(\S+) incontri/gi, FIGHTS], [/(\S+) tornei/gi, CUPS], [/(\S+) pugili inventati/gi, ALL.length], [/(\S+) esercizi/gi, DRILLS.length], [/(\S+) mosse speciali/gi, Object.keys(MOVES).length], [/(\S+) colpi finali/gi, Object.keys(FINISHERS).length], [/(\S+) pezzi/gi, PIECES], [/(\S+) potenziamenti/gi, ECO.boosts.most], [/fissi sono (\S+),/gi, 2], [/(\S+) pollici/gi, 2]],
  en: [[/(\S+) divisions/gi, DIVISIONS.length], [/(\S+) fights/gi, FIGHTS], [/(\S+) knockout tournaments/gi, CUPS], [/(\S+) boxers invented/gi, ALL.length], [/(\S+) exercises/gi, DRILLS.length], [/(\S+) special moves/gi, Object.keys(MOVES).length], [/(\S+) finishers/gi, Object.keys(FINISHERS).length], [/(\S+) pieces of gear/gi, PIECES], [/(\S+) boosts/gi, ECO.boosts.most], [/only (\S+) fixed buttons/gi, 2], [/(\S+) thumbs/gi, 2]],
};
/** The lines that are there or not according to a switch. on: whether the version of today has it; says: what a line without its bracket would be saying. */
const ads = /^oath\.admob\.app=ca-app-pub-\d{16}~\d{10}\s*$/m.test(read('android/gradle.properties'));
const SWITCHES = [['[SE LE PUBBLICITÀ SONO ACCESE]', '[IF ADS ARE ON]', ads, /annunci|pubblicit|\bads?\b|advert/i], ['[SE GLI ACQUISTI SONO ACCESI]', '[IF PURCHASES ARE ON]', ACCOUNTS && !!SERVER, /soldi veri|real money/i], ['[SE LE SFIDE DAL VIVO SONO ACCESE]', '[IF LIVE FIGHTS ARE ON]', !!SERVER, /dal vivo|\blive\b/i]];

test('the texts are there in the two languages, none is empty or too long, and no line of one is missing in the other', () => {
  for (const l of LANGS) for (const [k, most] of Object.entries(TEXTS)) { const t = text(l, k).trim(), n = [...t].length; assert.ok(n > 0 && n <= most, `${l}/${k}: ${n} letters, ${most} at most`); if (k !== 'full') assert.ok(!t.includes('\n'), `${l}/${k} is one line`); }
  const lines = (l) => text(l, 'full').trim().split('\n').filter((x) => x.trim() && !/^Please note: /.test(x)); assert.equal(lines('it').length, lines('en').length);
});

test('every number of the texts is the one of the game', () => {
  for (const l of LANGS) for (const k of ['title', 'short', 'full']) {
    let t = text(l, k).replace(/\b3D\b/g, ''); if (k === 'full') for (const [re] of CLAIMS[l]) assert.match(t, new RegExp(re.source, 'i'), `${l}: ${re} is said`);
    for (const [re, want] of CLAIMS[l]) for (const m of t.matchAll(re)) { const n = value(m[1]); if (Number.isNaN(n)) continue; assert.equal(n, want, `${l}/${k}: «${m[0]}»`); t = t.replace(m[0], m[0].replace(m[1], '')); }
    assert.equal(t.match(/\d+/)?.[0], undefined, `${l}/${k}: a number that nobody counts`);
  }
  assert.equal(new Set(DIVISIONS.flatMap((d) => d.fights)).size, FIGHTS, 'no fight is counted twice'); assert.equal(FIGHTS, FOES.length + STOPS.filter((p) => p.kind !== 'gym' && !['it-bout', 'it-title'].includes(p.id)).length, 'the nine at home, and every stop where one fights');
});

test('what is not to be said is not said', () => {
  for (const l of LANGS) for (const k of Object.keys(TEXTS)) { const t = text(l, k); assert.doesNotMatch(t, /BOXING CHAMPION/i); assert.doesNotMatch(t, /Ultimo Gong/, 'the old name'); assert.doesNotMatch(t, /€|\$|\beuro\b/i); assert.doesNotMatch(t, /\bpresto\b|\bsoon\b|in arrivo|coming/i); assert.doesNotMatch(t, /cronist|commentary|commentator|arbitr|referee/i, 'there is none'); assert.doesNotMatch(t, /\bbest\b|\bmiglior|number (1|one)|numero (1|uno)|#1|\bnew\b|\bnuov[oaie]\b/i); assert.doesNotMatch(t, /—|–|undefined|null/); }
  for (const l of LANGS) assert.doesNotMatch(text(l, 'title') + text(l, 'short'), /gratis|gratuit|\bfree\b/i);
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
