// The final report (docs/RAPPORTO-FINALE.md): its percentages are the sum of its own tables, what it points at is there, and it never says finished while something essential is missing. Run: node --test tests/report.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL, FOES } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { STOPS } from '../web/src/world.js';
import { DRILLS, VERSION } from '../web/src/career.js';
import { MOVES, FINISHERS, SLOTS, slotOf } from '../web/src/specials.js';
import { ECO } from '../web/src/economy.js';
import { ACCOUNTS, ADS, SERVER } from '../web/src/netcfg.js';
import { ROAD } from './ladder.mjs';

const ROOT = new URL('../', import.meta.url), R = fs.readFileSync(new URL('docs/RAPPORTO-FINALE.md', ROOT), 'utf8');
const N = Object.fromEntries('zero uno due tre quattro cinque sei sette otto nove dieci undici dodici tredici quattordici quindici sedici'.split(' ').map((w, n) => [w, n])), num = (w) => N[w.toLowerCase()] ?? Number(w);
/** Where it says that the game can go out, in whatever way. What is quoted between « » is not said by the report, and «non» just before takes it back. */
const ready = (t) => t.replace(/«[^»]*»/g, '').replace(/\*\*/g, '').match(/(?<!\bnon\s+)(?<!\p{L})è\s+finit[oa]\b|(?<!\bnon\s+)\bsi\s+può\s+(?:già\s+)?(?:vendere|pubblicare)\b|(?<!\bnon\s+(?:è\s+|sono\s+)?)\bpront[oaie]\s+per\s+(?:la\s+vendita|essere\s+vendut[oaie]|i\s+negozi)\b/giu) || [];
/** The chapters: { n: { text, yes, half, no, of, says } }. A state is the second cell of a row, and may be worth more than one thing asked: «sì × 3». */
const chapters = Object.fromEntries([...R.matchAll(/^## (\d+)\. (.+)\n([\s\S]*?)(?=^## |^---$)/gm)].map(([, n, title, text]) => {
  const c = { title, text, yes: 0, half: 0, no: 0 }, tables = text.trim().split(/\n\s*\n/).filter((b) => /^\| [^|]+ \| Stato \|/.test(b)); assert.equal(tables.length, 1, `chapter ${n}: one table with the states, and what else it measures is told in another one`); for (const l of tables[0].split('\n').filter((x) => x.startsWith('|')).slice(2)) { const s = l.split('|')[2].trim(), m = /^(sì|a metà|no)(?: × (\d+))?$/.exec(s); assert.ok(m, `chapter ${n}: a state that is none of the three: ${s}`); c[{ sì: 'yes', 'a metà': 'half', no: 'no' }[m[1]]] += +(m[2] || 1); }
  c.of = c.yes + c.half + c.no; c.is = Math.round(((c.yes + c.half / 2) / c.of) * 100); c.says = +/\*\*Percentuale: (\d+)%\.?\*\*/.exec(text)?.[1]; return [n, c];
}));

test('every chapter of the document is there, and its percentage is the sum of its table, below and in the summary', () => {
  assert.deepEqual(Object.keys(chapters).map(Number), Array.from({ length: 23 }, (_, i) => i + 1)); for (const n in chapters) { const c = chapters[n]; assert.equal(c.says, c.is, `chapter ${n}: ${c.yes} yes, ${c.half} half, ${c.no} no`); assert.equal(+new RegExp(`^\\| ${n}\\. [^|]+\\| (\\d+)% \\|`, 'm').exec(R)?.[1], c.is, `the summary, chapter ${n}`); }
});
test('the two totals are the mean of the chapters from 3 to 21, without what is half done and with it, and the conditions are those of chapter 22', () => {
  const L = Object.entries(chapters).filter(([n]) => n >= 3 && n <= 21).map(([, c]) => c), mean = (f) => Math.round((L.reduce((a, c) => a + f(c) / c.of, 0) / L.length) * 100); assert.equal(L.length, 19);
  assert.equal(+/<!-- pieno -->(\d+)%/.exec(R)?.[1], mean((c) => c.yes), 'only what is there and proved'); assert.equal(+/<!-- totale -->(\d+)%/.exec(R)?.[1], mean((c) => c.yes + c.half / 2), 'half for what is half done'); assert.ok(R.indexOf('<!-- pieno -->') < R.indexOf('<!-- totale -->'), 'the harder one is told first');
  const c = chapters[22]; assert.equal(c.of, 16, 'the document has sixteen of them'); assert.equal(/<!-- condizioni -->(\d+ su \d+)/.exec(R)[1], `${c.yes} su ${c.of}`); for (const re of [/Le altre (\S+) sono a metà/, /\| (\S+) condizioni su sedici sono a metà/, /tutte e sedici, e (\S+) sono a metà/]) assert.equal(num(re.exec(R)?.[1] || ''), c.half, String(re));
});
test('it does not say finished while a condition is not kept, and every file it names is there', () => {
  if (chapters[22].yes < 16) { assert.ok(!/completat/i.test(R), 'a word that cannot be used yet'); assert.deepEqual(ready(R), []); assert.match(R, /Non è pronto per essere venduto/); }
  for (const t of ['È **pronto per la vendita**.', 'Il gioco è\nfinito.', 'Oggi si può vendere.', 'Non manca niente: è pronto per essere venduto.', 'Le app sono pronte per i negozi.', 'Adesso si può già pubblicare.']) assert.equal(ready(t).length, 1, t); for (const t of ['Non è pronto per la vendita.', 'Il gioco **non è finito**.', 'Non si può vendere.', 'Condizioni per dire «pronto per la vendita»: poche.']) assert.deepEqual(ready(t), [], t);
  for (const [, f] of R.matchAll(/`((?:web|tests|tools|server|android|ios|store|docs|\.github)\/[\w./-]*)`/g)) assert.ok(fs.existsSync(new URL(f.startsWith('.github') ? `../../${f}` : f, ROOT)), f); for (const [, f] of R.matchAll(/\]\(([^)#]+)\)/g)) assert.ok(fs.existsSync(new URL(f, new URL('docs/', ROOT))), f);
  assert.ok(!/[—–]|TODO|undefined/.test(R)); assert.ok(!/BOXING CHAMPION/i.test(R));
});
test('the numbers that the last run fills in are numbers, and the register says the same', () => {
  const run = /<!-- prove -->(\d+) prove, (\d+) fallite/.exec(R), files = /<!-- file -->(\d+) file nuovi e (\d+) cambiati/.exec(R); assert.ok(run, 'how many tests'); assert.ok(files, 'how many files'); assert.equal(run[2], '0');
  assert.ok(fs.readFileSync(new URL('docs/REGISTRO.md', ROOT), 'utf8').includes(`\n- ${run[1]} prove automatiche, 0 fallite.`), 'the same run in docs/REGISTRO.md'); assert.ok((R.match(/\*\*\[da rifare sulla versione finale\]\*\*/g) || []).length > 5, 'the marks for whoever makes the last version');
});
test('what it says of the game is what the game is today: how many of each thing, which save, what is switched off, what is still to be confirmed', () => {
  const cups = (d) => d.fights.filter((id) => STOPS.find((p) => p.id === id)?.kind === 'cup').length, open = fs.readFileSync(new URL('CREDITS.md', ROOT), 'utf8').split('## Da confermare prima di pubblicare')[1].match(/^\d+\. \*\*/gm).length, each = SLOTS.map((k) => Object.keys(MOVES).filter((id) => slotOf(id) === k).length);
  for (const [r, ...want] of [[/(\d+) pugili: `web/, ALL.length], [/: (\d+) incontri diversi in tutto/, DIVISIONS.reduce((n, d) => n + d.fights.length, 0)], [/(\d+) mosse speciali e (\d+) finali/, Object.keys(MOVES).length, Object.keys(FINISHERS).length], [/(\S+) esercizi in tutto/, DRILLS.length], [/Sono (\S+), almeno uno in ogni divisione/, STOPS.filter((p) => p.kind === 'cup').length],
    [/(\S+) per incontro\. Quanto aiutano/, ECO.boosts.most], [/Versione (\d+); le carriere della 1 e della 2/, VERSION], [/\| Sono (\S+), in fondo a \[CREDITS/, open], [/Restano (\S+) punti da confermare/, open], [/con i suoi (\S+) punti aperti/, open], [/\| a metà \| (\S+) punti da confermare/, open], [/^8\. (\S+) punti sulle licenze da confermare/m, open],
    [/(\d+) incontri che servono per arrivare all'ultimo/, FOES.length + ROAD.length], [/Le occasioni sono (\S+): quattro difese e due modi/, SLOTS.length], [/Per ognuna ci sono (\S+) o (\S+) mosse/, Math.min(...each), Math.max(...each)]]) { const m = r.exec(R); assert.ok(m, String(r)); assert.deepEqual(m.slice(1).map(num), want, String(r)); }
  assert.ok(DIVISIONS.every((d) => cups(d) > 0), 'a division without a tournament: chapter 5'); assert.equal(R.includes('Oggi non si può comprare niente'), !(ACCOUNTS && SERVER)); assert.equal(R.includes('Scritti e spenti: capitoli 13 e 14'), !(ADS || (ACCOUNTS && SERVER)));
});
