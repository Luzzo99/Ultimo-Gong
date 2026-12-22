// Draws the app icon for build_icons.py, full and with room for round masks. Needs Playwright and a static server on the game folder.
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
for (const [name, fit] of [['full', 1], ['mask', 0.84]]) fs.writeFileSync(`${out}/${name}.png`, Buffer.from((await page.evaluate((f) => window.icon(f), fit)).split(',')[1], 'base64'));
await browser.close();
