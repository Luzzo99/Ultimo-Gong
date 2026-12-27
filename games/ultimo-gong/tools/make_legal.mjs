// Writes the pages of the law that the server keeps for the stores (server/legale/). The Italian policy and terms come whole from web/src/legal.js, the same words that the game shows; in the other pages, that are written by hand, only the
// facts of the owner are put in their places, <data value="name of the fact">. What he has not said yet in web/src/owner.js stays as [DA COMPLETARE: …], and can be put in and changed as many times as one wants.
// Usage: node tools/make_legal.mjs, after every change of web/src/legal.js or of web/src/owner.js
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { day, legal, rich } from '../web/src/legal.js';
import { OWNER } from '../web/src/owner.js';

export const DIR = new URL('../server/legale/', import.meta.url);
const WRITTEN = { 'privacy.html': ['policy', '/en/privacy'], 'termini.html': ['terms', '/en/terms'] }, HAND = ['index.html', 'supporto.html', 'cancella-account.html', 'en/privacy.html', 'en/terms.html', 'en/support.html', 'en/delete-account.html'];
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), gap = (what) => `[DA COMPLETARE: ${what}]`, ENGLISH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Each fact: what to ask for, and how it is written in the two languages. */
const FACTS = {
  name: ['nome e cognome, o ragione sociale'], address: ['indirizzo postale'], vat: ['partita IVA o codice fiscale'], email: ['email'], phone: ['telefono'], published: ['data di pubblicazione', (v, en) => day(v, en ? ENGLISH : undefined)],
  answer: ['quanti giorni', (v, en) => `${v} ${en ? 'days' : 'giorni'}`], notice: ['quanti giorni prima, per esempio 60', (v) => `${v} days`], stats: ['durata scelta in Google Analytics, 2 o 14 mesi', (v) => `${v} months`], books: ['per quanto tempo, secondo il commercialista', (v) => `for ${v} years`],
};
const fact = (O, k, en) => { const [what, form = (v) => v] = FACTS[k]; return esc((O[k] && form(O[k], en)) || gap(what)); };
const draft = (O, en) => (O.checked === 'yes' ? '<p class="draft" hidden></p>' : `<p class="draft">${en ? 'Draft' : 'Bozza'}. ${gap('far leggere questa pagina a un avvocato')}</p>`);
const lines = (l) => l.map((p, i) => { const li = (x) => x?.startsWith('- '), t = rich(esc(p.replace(/^- /, '')), (x, to) => `<a href="${to}">${x}</a>`); return li(p) ? `${li(l[i - 1]) ? '' : '<ul>\n'}  <li>${t}</li>${li(l[i + 1]) ? '' : '\n</ul>'}` : `<p>${t}</p>`; }).join('\n');

/** The page of the server with this name, as it has to be. */
export function made(file, O = OWNER, read = (f) => fs.readFileSync(new URL(f, DIR), 'utf8')) {
  if (!WRITTEN[file]) { const en = file.startsWith('en/'); return read(file).replace(/<p class="draft".*<\/p>/, () => draft(O, en)).replace(/<data value="(\w+)">.*?<\/data>/g, (_, k) => `<data value="${k}">${fact(O, k, en)}</data>`); }
  const [k, other] = WRITTEN[file], D = legal(O, gap)[k]; return `<!doctype html>
<html lang="it">
<!-- Written by tools/make_legal.mjs from web/src/legal.js: a change made here is lost. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(D.title)} · Oath of the Ring</title>
<link rel="stylesheet" href="/stile.css">
</head>
<body>
<header><a href="/">OATH OF THE RING</a><nav><a href="/privacy">Privacy</a> <a href="/termini">Condizioni</a> <a href="/supporto">Assistenza</a> <a href="/cancella-account">Cancella il profilo</a> <a href="${other}" hreflang="en">English</a></nav></header>
<main>
<h1>${esc(D.title)}</h1>
${draft(O)}
<p class="date">Ultima modifica: ${fact(O, 'published')}</p>
${D.parts.map(([t, l]) => `<h2>${esc(t)}</h2>\n${lines(l)}`).join('\n')}
</main>
<footer>${fact(O, 'name')} · ${fact(O, 'email')}</footer>
</body>
</html>
`;
}
export const PAGES = [...Object.keys(WRITTEN), ...HAND];

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of PAGES) { const t = made(f), n = new Set(t.match(/\[DA COMPLETARE: [^\]]*\]/g)).size; fs.writeFileSync(new URL(f, DIR), t); console.log(`server/legale/${f}${n ? `: ${n === 1 ? 'manca una cosa' : `mancano ${n} cose`}` : ''}`); }
