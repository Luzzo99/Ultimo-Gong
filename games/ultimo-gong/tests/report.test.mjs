// The final report (docs/RAPPORTO-FINALE.md): its percentages are the sum of its own tables, what it points at is there, and it never says finished while something essential is missing. Run: node --test tests/report.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL } from '../web/src/roster.js';
import { DIVISIONS } from '../web/src/divisions.js';
import { STOPS } from '../web/src/world.js';
import { DRILLS, VERSION } from '../web/src/career.js';
import { MOVES, FINISHERS } from '../web/src/specials.js';
import { ECO } from '../web/src/economy.js';
import { ACCOUNTS, ADS, SERVER } from '../web/src/netcfg.js';

const ROOT = new URL('../', import.meta.url), R = fs.readFileSync(new URL('docs/RAPPORTO-FINALE.md', ROOT), 'utf8');
/** The chapters: { n: { text, yes, half, no, of, says } }. A state is the second cell of a row, and may be worth more than one thing asked: «sì × 3». */
const chapters = Object.fromEntries([...R.matchAll(/^## (\d+)\. (.+)\n([\s\S]*?)(?=^## |^---$)/gm)].map(([, n, title, text]) => {
  const c = { title, text, yes: 0, half: 0, no: 0 }; for (const l of text.split('\n').filter((x) => x.startsWith('|')).slice(2)) { const s = l.split('|')[2].trim(), m = /^(sì|a metà|no)(?: × (\d+))?$/.exec(s); assert.ok(m, `chapter ${n}: a state that is none of the three: ${s}`); c[{ sì: 'yes', 'a metà': 'half', no: 'no' }[m[1]]] += +(m[2] || 1); }
  c.of = c.yes + c.half + c.no; c.is = Math.round(((c.yes + c.half / 2) / c.of) * 100); c.says = +/\*\*Percentuale: (\d+)%\.?\*\*/.exec(text)?.[1]; return [n, c];
}));

test('every chapter of the document is there, and its percentage is the sum of its table, below and in the summary', () => {
  assert.deepEqual(Object.keys(chapters).map(Number), Array.from({ length: 23 }, (_, i) => i + 1)); for (const n in chapters) { const c = chapters[n]; assert.equal(c.says, c.is, `chapter ${n}: ${c.yes} yes, ${c.half} half, ${c.no} no`); assert.equal(+new RegExp(`^\\| ${n}\\. [^|]+\\| (\\d+)% \\|`, 'm').exec(R)?.[1], c.is, `the summary, chapter ${n}`); }
});
test('the total is the mean of the chapters from 3 to 21, and the conditions are those of chapter 22', () => {
  const L = Object.entries(chapters).filter(([n]) => n >= 3 && n <= 21).map(([, c]) => ((c.yes + c.half / 2) / c.of) * 100); assert.equal(L.length, 19); assert.equal(+/<!-- totale -->(\d+)%/.exec(R)[1], Math.round(L.reduce((a, b) => a + b) / 19));
  const c = chapters[22]; assert.equal(c.of, 16, 'the document has sixteen of them'); assert.equal(/<!-- condizioni -->(\d+ su \d+)/.exec(R)[1], `${c.yes} su ${c.of}`);
});
test('it does not say finished while a condition is not kept, and every file it names is there', () => {
  if (chapters[22].yes < 16) { assert.ok(!/completat|pronto per la vendita\*\*/i.test(R), 'a word that cannot be used yet'); assert.match(R, /Non è pronto per essere venduto/); }
  for (const [, f] of R.matchAll(/`((?:web|tests|tools|server|android|ios|store|docs|\.github)\/[\w./-]*)`/g)) assert.ok(fs.existsSync(new URL(f.startsWith('.github') ? `../../${f}` : f, ROOT)), f); for (const [, f] of R.matchAll(/\]\(([^)#]+)\)/g)) assert.ok(fs.existsSync(new URL(f, new URL('docs/', ROOT))), f);
  assert.ok(!/[—–]|TODO|undefined/.test(R)); assert.ok(!/BOXING CHAMPION/i.test(R));
});
test('the numbers that the last run fills in are numbers, and the register says the same', () => {
  const run = /<!-- prove -->(\d+) prove, (\d+) fallite/.exec(R), files = /<!-- file -->(\d+) file nuovi e (\d+) cambiati/.exec(R); assert.ok(run, 'how many tests'); assert.ok(files, 'how many files'); assert.equal(run[2], '0');
  assert.ok(fs.readFileSync(new URL('docs/REGISTRO.md', ROOT), 'utf8').includes(`\n- ${run[1]} prove automatiche, 0 fallite.`), 'the same run in docs/REGISTRO.md'); assert.ok((R.match(/\*\*\[da rifare sulla versione finale\]\*\*/g) || []).length > 5, 'the marks for whoever makes the last version');
});
test('what it says of the game is what the game is today: how many of each thing, which save, what is switched off, what is still to be confirmed', () => {
  const N = { due: 2, sei: 6, sette: 7, undici: 11 }, num = (w) => N[w.toLowerCase()] ?? Number(w), cups = (d) => d.fights.filter((id) => STOPS.find((p) => p.id === id)?.kind === 'cup').length, open = fs.readFileSync(new URL('CREDITS.md', ROOT), 'utf8').split('## Da confermare prima di pubblicare')[1].match(/^\d+\. \*\*/gm).length;
  for (const [r, ...want] of [[/(\d+) pugili: `web/, ALL.length], [/: (\d+) incontri diversi in tutto/, DIVISIONS.reduce((n, d) => n + d.fights.length, 0)], [/(\d+) mosse speciali e (\d+) finali/, Object.keys(MOVES).length, Object.keys(FINISHERS).length], [/(\S+) esercizi in tutto/, DRILLS.length], [/Sono (\S+), nelle prime quattro divisioni/, STOPS.filter((p) => p.kind === 'cup').length],
    [/(\S+) per incontro\. Quanto aiutano/, ECO.boosts.most], [/Versione (\d+); le carriere della 1 e della 2/, VERSION], [/\| Sono (\S+), in fondo a \[CREDITS/, open]]) { const m = r.exec(R); assert.ok(m, String(r)); assert.deepEqual(m.slice(1).map(num), want, String(r)); }
  assert.equal(cups(DIVISIONS.at(-1)), 0, 'the last division has a cup now: chapter 5'); assert.equal(R.includes('Oggi non si può comprare niente'), !(ACCOUNTS && SERVER)); assert.equal(R.includes('Scritti e spenti: capitoli 13 e 14'), !(ADS || (ACCOUNTS && SERVER)));
});
