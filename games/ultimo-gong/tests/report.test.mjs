// The final report (docs/RAPPORTO-FINALE.md): its percentages are the sum of its own tables, what it points at is there, it never says finished while something essential is missing, and the other documents that the owner reads do not say the opposite. Run: node --test tests/report.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ALL, FOES } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { STOPS } from '../web/src/world.js';
import { DRILLS, VERSION } from '../web/src/career.js';
import { MOVES, FINISHERS, SLOTS, slotOf } from '../web/src/specials.js';
import { ECO } from '../web/src/economy.js';
import { ACCOUNTS, ADS, SERVER } from '../web/src/netcfg.js';
import { T } from '../web/src/text.js';
import { IMAGES } from '../tools/store_rules.mjs';
import { ROAD } from './ladder.mjs';

const ROOT = new URL('../', import.meta.url), read = (f) => fs.readFileSync(new URL(f, ROOT), 'utf8'), R = read('docs/RAPPORTO-FINALE.md'), REGISTER = read('docs/REGISTRO.md'), SHOPS = read('docs/NEGOZI.md'), CREDITS = read('CREDITS.md'), ANDROID = read('android/README.md');
/** The automations of GitHub: { name of the file: text }. */
const WORK = Object.fromEntries(fs.readdirSync(new URL('../../.github/workflows/', ROOT)).filter((f) => /^oath-.+\.yml$/.test(f)).map((f) => [f, read(`../../.github/workflows/${f}`)]));
/** The one line of a text that begins so: a row of a table, a point of a list. And the state of a row, without how many it is worth. */
const line = (begins, t = R) => { const l = t.split('\n').filter((x) => x.startsWith(begins)); assert.equal(l.length, 1, `${l.length} lines begin with «${begins}»`); return l[0]; }, state = (l) => l.split('|')[2].trim().replace(/ × \d+$/, '');
/** What is wrong with the marks of whoever still has to write, '' if nothing. They belong to a draft, that says so in its first words and has some; the report that is no longer one has none. */
const MARK = '**[da rifare sulla versione finale]**', marks = (t) => t.split('da rifare sulla versione finale').length - 1, marked = (t) => (/^\*\*Bozza /m.test(t) ? (marks(t) > 1 ? '' : 'nothing is left to be written: it is no longer a draft') : marks(t) ? 'a mark of the draft in the final report' : '');
const HEAD = /sulla versione di lavoro `([0-9a-f]{7})`/.exec(R)?.[1];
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
  assert.ok(REGISTER.includes(`\n- ${run[1]} prove automatiche, 0 fallite.`), 'the same run in docs/REGISTRO.md');
});
test('a draft says that it is one and has the marks of what is still to be written; whoever takes «Bozza» away takes every mark away', () => {
  assert.equal(marked(R), ''); assert.ok(HEAD, 'which version it speaks of'); assert.equal(marks(R), R.split(MARK).length - 1, 'one kind of mark alone'); assert.doesNotMatch(R, /\[da fare/);
  const last = R.replaceAll(MARK, '').replace(/^\*\*Bozza del/m, '**'); assert.equal(marked(last), ''); assert.match(marked(`${last}\n${MARK}`), /final report/); assert.match(marked(last.replace(/^\*\*/m, '**Bozza ')), /no longer/); assert.equal(marked(`**Bozza del 29 dicembre 2026** ${MARK}\n| 20 | a metà | ${MARK} |`), '');
});
test('what has been run is told with the version that it was run on: «su questa versione» only if all of it was', () => {
  const row = line('| Eseguite tutte, errori corretti |'), on = [...row.matchAll(/`([0-9a-f]{7})`/g)].map((m) => m[1]); assert.ok(on.includes(HEAD), 'the tests of the version of the report'); for (const s of row.split(/(?<=\.)\s/)) if (/\.yml`/.test(s)) assert.match(s, /`[0-9a-f]{7}`/, 'a run, and not on which version');
  const wrong = (l, of) => /quest[ao] versione/.test(l) && [...new Set(of)].some((v) => v !== HEAD); for (const l of [row, line('| Prove eseguite |')]) assert.ok(!wrong(l, on), l); assert.ok(wrong('Tutte su questa versione', [HEAD, '0000000'])); assert.ok(!wrong('Tutte su questa versione', [HEAD]));
});
test('what it says of the game is what the game is today: how many of each thing, which save, what is switched off, what is still to be confirmed', () => {
  const cups = (d) => d.fights.filter((id) => STOPS.find((p) => p.id === id)?.kind === 'cup').length, open = CREDITS.split('## Da confermare prima di pubblicare')[1].match(/^\d+\. \*\*/gm).length, each = SLOTS.map((k) => Object.keys(MOVES).filter((id) => slotOf(id) === k).length);
  for (const [r, ...want] of [[/(\d+) pugili: `web/, ALL.length], [/: (\d+) incontri diversi in tutto/, DIVISIONS.reduce((n, d) => n + d.fights.length, 0)], [/(\d+) mosse speciali e (\d+) finali/, Object.keys(MOVES).length, Object.keys(FINISHERS).length], [/(\S+) esercizi in tutto/, DRILLS.length], [/Sono (\S+), almeno uno in ogni divisione/, STOPS.filter((p) => p.kind === 'cup').length],
    [/(\S+) per incontro\. Quanto aiutano/, ECO.boosts.most], [/Versione (\d+); le carriere della 1 e della 2/, VERSION], [/\| Sono (\S+), in fondo a \[CREDITS/, open], [/Restano (\S+) punti da confermare/, open], [/con i suoi (\S+) punti aperti/, open], [/\| a metà \| (\S+) punti da confermare/, open], [/^8\. (\S+) punti sulle licenze da confermare/m, open],
    [/(\d+) incontri che servono per arrivare all'ultimo/, FOES.length + ROAD.length], [/Le occasioni sono (\S+): quattro difese e due modi/, SLOTS.length], [/Per ognuna ci sono (\S+) o (\S+) mosse/, Math.min(...each), Math.max(...each)]]) { const m = r.exec(R); assert.ok(m, String(r)); assert.deepEqual(m.slice(1).map(num), want, String(r)); }
  assert.ok(DIVISIONS.every((d) => cups(d) > 0), 'a division without a tournament: chapter 5'); assert.equal(R.includes('Oggi non si può comprare niente'), !(ACCOUNTS && SERVER)); assert.equal(R.includes('Scritti e spenti: capitoli 13 e 14'), !(ADS || (ACCOUNTS && SERVER)));
});
test('what he has to decide is said to him with its weight: the licences, the two boosts, the age', () => {
  const open = CREDITS.split('## Da confermare prima di pubblicare')[1], row = line('| 6 |'), point = line('8. ');
  for (const [is, word] of [[/^\d+\. \*\*Il nome /m, /registri dei marchi/], [/^\d+\. \*\*Il progetto è pubblico/m, /copiar.*vender/], [/^\d+\. \*\*Di chi è il gioco/m, /diritti del gioco.* (?:è|sono) scritt/]]) if (is.test(open)) for (const l of [row, point]) assert.match(l, word);
  const n = (begins) => line(begins).match(/\d+/g), none = n('| Niente |'), two = n('| Due potenziamenti |'), up = n('| La rialzata dopo il KO |'), asks = line('| 8 |'); assert.ok(asks.includes(`da ${none[0]} vittorie su 100 a circa ${two[0]} senza attrezzatura, e da ${none[1]} a circa ${two[1]} con la migliore`), 'the boosts alone, and not all the aids together'); assert.ok(asks.includes(`: ${up[0]} e ${up[1]} (`));
  if (/Se si può correggere l'età/.test(SHOPS)) { assert.match(asks, /Meno di 14/); assert.match(R.split('## Problemi ancora presenti')[1], /Meno di 14/); } if (/Saracinesca/.test(read('docs/COMANDI-5.md'))) assert.match(line('| Diretto, gancio, montante e pugno basso'), /tranne uno.*Saracinesca/); assert.doesNotMatch(R + REGISTER, /workers\.dev/, 'the project is public: the address of the trial is his');
});
test('the pictures and the film of the page are done when they are where it says', () => {
  const shots = line('| Immagini della pagina |'), film = line('| Materiale promozionale |'), all = line('| 11. Materiale per la pagina di Google Play |'), here = (f) => fs.existsSync(new URL(`store/play/img/${f}`, ROOT)), done = Object.values(IMAGES).every((k) => k.files.filter(here).length >= k.least), n = Object.entries(IMAGES).filter(([k]) => k !== 'icon').flatMap(([, k]) => k.files).filter(here).length;
  if (state(shots) === 'sì') { assert.ok(done, 'store/play/img does not have what tools/store_rules.mjs asks'); if (/Venti/.test(shots)) assert.equal(n, 20); } if (state(film) === 'sì') { assert.match(WORK['oath-film.yml'], /^ {2}SIZE: good\b/m, 'the small one is for looking at it'); assert.match(film, /«OATH, il filmato»/); }
  if (state(all) === 'sì') assert.deepEqual([state(shots), state(film)], ['sì', 'sì']); for (const [, name] of R.matchAll(/«(OATH[^»]*)»/g)) assert.ok(Object.values(WORK).some((w) => w.includes(`"${name.replace(/, (?:in piccolo|da rifare)$/, '')}"`)), `no automation makes a draft called «${name}»`);
});
test('the numbers that git and the other files know are the same here: files, steps, where the package comes out, which automations start by themselves, how much memory', () => {
  const says = /<!-- file -->(\d+) file nuovi e (\d+) cambiati\*\*, e (\S+) tolt[oi]/.exec(R); assert.ok(says); const git = (...a) => execFileSync('git', a, { cwd: fileURLToPath(ROOT), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean), F = 'docs/RAPPORTO-FINALE.md';
  let list = null; try { const open = git('status', '--porcelain', '--', F).length > 0; list = git('diff', '--no-renames', '--name-status', 'ripristino-2026-12-27', ...(open ? [] : git('log', '-1', '--format=%H', '--', F)), '--', '.').concat(open ? git('ls-files', '--others', '--exclude-standard', '--', '.').map((f) => `A\t${f}`) : []); } catch { /* not a clone, or one without its history */ } // as it was when the report was last written: what comes after is not its business
  if (list) for (const [k, n] of [['A', +says[1]], ['M', +says[2]], ['D', num(says[3])]]) { const is = list.filter((l) => l[0] === k).length; assert.ok(Math.abs(is - n) <= (line('Dal punto di ripristino').includes(MARK) ? 40 : 0), `${k}: git counts ${is}, the report says ${n}`); }
  const steps = ANDROID.split("## Play Console, in quest'ordine")[1].split('\n## ')[0].match(/^\d+\. /gm).length, [, n, names] = /(\S+) passi, in ordine: ([^.]+)\./.exec(line('| Passaggi per pubblicare su Google Play |')); assert.deepEqual([num(n), names.split(', ').length], [steps, steps]);
  const out = /app\/build\/outputs\/\S+\.aab/, aab = line('| 5. Pacchetto `.aab` per Google Play |'); assert.equal(out.exec(aab)?.[0], out.exec(ANDROID)[0]); assert.match(aab, /non lo conserva/);
  const [alone, asked] = line('- Rifare le prove ').split('partono da sole'); assert.ok(alone && asked); for (const [f, word] of [['oath-store.yml', /immagini del negozio/], ['oath-film.yml', /filmato/], ['oath-whole.yml', /carriere intere/]]) { const w = WORK[f].split('\non:')[1].split('\npermissions:')[0]; assert.equal(word.test(asked), !w.includes('games/ultimo-gong/'), f); assert.doesNotMatch(alone, word); }
  for (const s of R.split(/(?<=[.;|])\s/)) if (/(?<![\d,])2 GB/.test(s)) assert.match(s, /non lo sa nessuno/, 'the pretended phones had half a gigabyte more');
});
test('the documents that the report sends him to do not say the opposite of it', () => {
  assert.equal(T.options.title, 'Impostazioni'); for (const f of ['docs/REGISTRO.md', 'docs/GRAFICA.md', 'docs/NEGOZI.md', 'docs/TELEFONI-VERI.md']) assert.doesNotMatch(read(f), /\bOpzioni\b/, `${f}: the page is called Impostazioni`);
  assert.equal(state(line('| Gemme dai video premiati |')), state(line('| Video per rialzarsi e per un premio |')), 'the same videos, in two chapters'); if (/annunci visti finora sono solo quelli di prova di Google/.test(R)) for (const [f, no] of [['docs/REGISTRO.md', /Nessun annuncio è mai comparso|neanche simulato/], ['docs/NEGOZI.md', /mai stato provato con Apple, con Google o con AdMob/], ['docs/PUBBLICITA.md', /mai con AdMob/]]) assert.doesNotMatch(read(f), no, f);
  if (/Li hai ascoltati/.test(line('| Pugni, impatti su guantoni e corpo, '))) for (const f of ['docs/REGISTRO.md', 'docs/FIGHTFLOW.md', 'docs/DUAL-THUMB.md']) assert.doesNotMatch(read(f), /Nessuno li ha ancora ascoltati|suoni ad orecchio/, `${f}: he has listened to the sounds`);
  assert.match(SHOPS, /^\| Interazione con il prodotto [^\n]*pubblicità \| sì, per gli annunci \| no \|$/m, 'the library of the adverts declares it linked to who plays: notices of the iPhone run of 29 December');
  const ours = [...read('ios/UltimoGong/PrivacyInfo.xcprivacy').matchAll(/<string>NSPrivacyCollectedDataType(?!Purpose)(\w+)<\/string>/g)].map((m) => ({ UserID: 'ID utente', PurchaseHistory: 'Cronologia degli acquisti', GameplayContent: 'Contenuti di gioco', ProductInteraction: 'Interazione con il prodotto' })[m[1]]), rows = SHOPS.split("### Privacy dell'app (App Store Connect)")[1].match(/^\| (?!Dato|---)[^|(]+/gm).map((x) => x.slice(2).trim());
  assert.deepEqual(rows.slice(0, ours.length), ours, 'the first rows are what our own code collects, as the file of the app says'); assert.equal(num(/raccoglie il nostro codice: le prime (\S+) righe/.exec(SHOPS)?.[1] || ''), ours.length);
  assert.equal(/AgeRestrictedTreatment\.TEEN/.test(read('android/app/src/main/kotlin/oath/ring/Ads.kt')), /Da 14 a 17 anni l'app dice a Google/.test(read('docs/PUBBLICITA.md')), 'what the app tells Google of his age is written on the page of the adverts');
  const sizes = (t) => [...new Set(t.match(/\b\d{3,4}x\d{3,4}\b/g))].sort(); assert.deepEqual(sizes(line('`.github/workflows/oath-look.yml` tocca il gioco', read('README.md'))), sizes(WORK['oath-look.yml']), 'the screens of README.md are not those of the automation');
});
