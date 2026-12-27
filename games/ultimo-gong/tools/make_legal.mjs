// Writes the privacy policy and the terms (legale/) from the same words that the game shows, web/src/legal.js: two pages with nothing to load, for the site and for the shops of the apps, that want an address for each.
// Usage: node tools/make_legal.mjs, after every change of web/src/legal.js or of web/src/owner.js
import fs from 'node:fs';
import { DATED, legal } from '../web/src/legal.js';

const OUT = new URL('../legale/', import.meta.url), PAGES = { policy: 'privacy.html', terms: 'termini.html' }, esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), D = legal();
const lines = (l) => l.map((p, i) => (p.startsWith('- ') ? `${l[i - 1]?.startsWith('- ') ? '' : '<ul>'}<li>${esc(p.slice(2))}</li>${l[i + 1]?.startsWith('- ') ? '' : '</ul>'}` : `<p>${esc(p)}</p>`)).join('\n');
fs.mkdirSync(OUT, { recursive: true });
for (const k in PAGES) {
  const other = k === 'policy' ? 'terms' : 'policy';
  fs.writeFileSync(new URL(PAGES[k], OUT), `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(D[k].title)} · Oath of the Ring</title>
<style>
:root { color-scheme: light dark; } body { max-width: 42rem; margin: 0 auto; padding: 2rem 1.2rem 4rem; font: 1.05rem/1.55 system-ui, sans-serif; } h1 { font-size: 1.8rem; line-height: 1.2; } h2 { margin-top: 2rem; font-size: 1.2rem; } li { margin: .3rem 0; } footer { margin-top: 3rem; opacity: .7; }
</style>
</head>
<body>
<h1>${esc(D[k].title)}</h1>
<p>Oath of the Ring</p>
${D[k].parts.map(([t, l]) => `<h2>${esc(t)}</h2>\n${lines(l)}`).join('\n')}
<footer><p>${DATED} · <a href="${PAGES[other]}">${esc(D[other].title)}</a></p></footer>
</body>
</html>
`);
  console.log(`legale/${PAGES[k]}`);
}
