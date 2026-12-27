// Renders the portraits build_cards.py turns into posters. Needs Playwright and a static server on the game folder.
// Usage: node portraits.mjs <http://host:port/path/to/tools/portrait.html> <out folder> [id ...]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); // also finds a global install

const ALL = ['ada', 'bullone', 'metronomo', 'gru', 'volpe', 'tamburo', 'cemento', 'specchio', 'fulmine', 'santoro', 'mistral', 'notaio', 'fegato', 'vulcano', 'catena', 'grattacielo', 'miraggio', 'falco', 'vespa', 'origami', 'bolero', 'eclissi', 'nessuno', 'p_nino', 'p_malik', 'p_kenji', 'p_rocco',
  'sampietrino', 'scirocco', 'gondola', 'nebbia', 'trifoglio', 'duende', 'carbone', 'boreale', 'colibri', 'abuelo', 'replay', 'rodeo', 'jackpot', 'bosforo', 'incenso', 'neon', 'monsone', 'steppa', 'giada', 'altopiano', 'scogliera', 'respiro', 'orologiaio', 'diamante', 'silenzio', 'baobab',
  'marionetta', 'talpa', 'ancora', 'murale', 'spazzaneve', 'gambetto', 'nodo', 'arciere', 'sarto', 'domino', 'campana', 'baleniere', 'aquilone', 'ritratto'];
const [url, out, ...ids] = process.argv.slice(2);
if (!url || !out) { console.error('portraits.mjs <url of portrait.html> <out folder> [id ...]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 1200 } });
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto(url);
await page.waitForFunction('window.done === true', null, { timeout: 40000 });
for (const id of ids.length ? ids : ALL) fs.writeFileSync(`${out}/${id}.png`, Buffer.from((await page.evaluate((i) => window.shoot(i), id)).split(',')[1], 'base64'));
await browser.close();
