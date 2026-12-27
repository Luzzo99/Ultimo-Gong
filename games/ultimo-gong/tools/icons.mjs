// Draws the app icon for build_icons.py: full, with room for round masks, and in the layers that Android moves apart. Needs Playwright and a static server on the game folder.
// Usage: node icons.mjs <http://host:port/path/to/tools/icon.html> <out folder>
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright'); // also finds a global install

const [url, out] = process.argv.slice(2);
if (!url || !out) { console.error('icons.mjs <url of icon.html> <out folder>'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await page.goto(url);
await page.waitForFunction('window.done === true', null, { timeout: 40000 });
for (const [name, fit, layer] of [['full', 1], ['mask', 0.84], ['ground', 1, 'ground'], ['mark', 0.68, 'mark'], ['mono', 0.68, 'mono']]) fs.writeFileSync(`${out}/${name}.png`, Buffer.from((await page.evaluate(([f, l]) => window.icon(f, l), [fit, layer])).split(',')[1], 'base64'));
await browser.close();
