// The copy that lets the game open without a network. Run: node --test tests/offline.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { made, stamp, written } from '../tools/make_sw.mjs';
import { VERSION } from '../web/src/version.js';

const WEB = new URL('../web/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, WEB)), HOME = 'https://site.test/a/web/';
const print = (s) => createHash('sha256').update(s).digest('base64');

/** The worker of one version of the game in a browser of straw. site: what the server hands out. shelf: what the device keeps. */
function worker(files, site, shelf) {
  const on = {}, asked = [];
  const list = JSON.stringify(Object.fromEntries(Object.entries(files).map(([f, s]) => [f, print(s)])));
  const store = { match: async (u) => shelf.get(u)?.clone(), put: async (u, r) => { shelf.set(u, r); }, keys: async () => [...shelf.keys()].map((url) => ({ url })), delete: async (r) => shelf.delete(r.url) };
  const fetch = async (q) => {
    const f = q.url.slice(HOME.length) || 'index.html'; asked.push(f);
    if (site[f] === undefined) throw new TypeError('no network');
    if (q.integrity && q.integrity !== `sha256-${print(site[f])}`) throw new TypeError('wrong fingerprint');
    return new Response(site[f]);
  };
  vm.runInNewContext(read('sw.js').toString().replace(/const FILES = \{[^}]*\};/, () => `const FILES = ${list};`), {
    self: { addEventListener: (k, f) => { on[k] = f; }, clients: { matchAll: async () => [], claim: async () => {} } }, location: new URL('sw.js', HOME), caches: { open: async () => store },
    fetch, URL, Response, Request: class { constructor(u, o) { this.url = new URL(u, HOME).href; Object.assign(this, o); } },
  });
  const wait = (k) => { let p; on[k]({ waitUntil: (q) => { p = q; } }); return p; };
  /** What the page gets for an address: text, or undefined when the worker leaves it to the browser. */
  const get = async (u, method = 'GET') => { let p; on.fetch({ request: { url: new URL(u, HOME).href, method }, respondWith: (q) => { p = q; } }); return p && (await p).text(); };
  return { asked, get, install: () => wait('install'), activate: () => wait('activate') };
}
const ONE = { 'index.html': 'page', 'src/a.js': 'a1', 'src/b.js': 'b1' }, TWO = { ...ONE, 'src/b.js': 'b2' };

test('the worker lists every file of the game as it is now', () => assert.deepEqual(written(), made(), 'run: node tools/make_sw.mjs'));
test('the version shown in the options is the one of these very files', () => { assert.match(VERSION, /^\d\d\.\d\d\.\d{4} · [0-9a-f]{6}$/); assert.ok(VERSION.endsWith(stamp(made())), 'run: node tools/make_sw.mjs'); });
test('the page and the manifest point at files that exist', () => {
  for (const [, f] of read('index.html').toString().matchAll(/(?:href|src)="([^":]+)"/g)) assert.ok(fs.existsSync(new URL(f, WEB)), f);
  for (const i of JSON.parse(read('manifest.json')).icons) { const b = read(i.src); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src); }
});
test('once copied, the game opens with no network', async () => {
  await assert.rejects(worker(ONE, {}, new Map()).install(), /network/);
  const w = worker(ONE, ONE, new Map()); await w.install(); await w.activate();
  for (const u of ['./', 'index.html', './?x=1#y']) assert.equal(await w.get(u), 'page');
  assert.equal(await w.get('src/a.js'), 'a1'); assert.equal(w.asked.length, 3);
  for (const u of ['constructor', 'nothing.js', '../other.js', 'https://elsewhere.test/a/web/index.html']) assert.equal(await w.get(u), undefined, u);
  assert.equal(await w.get('src/a.js', 'POST'), undefined);
});
test('a new version downloads only what changed, and the old one serves until it takes over', async () => {
  const shelf = new Map(), one = worker(ONE, ONE, shelf), two = worker(TWO, TWO, shelf); await one.install(); await one.activate();
  await two.install(); assert.deepEqual(two.asked, ['src/b.js']); assert.equal(await one.get('src/b.js'), 'b1'); assert.equal(await two.get('src/b.js'), 'b2');
  await two.activate(); assert.equal(shelf.size, 3);
});
test('a version that reached the servers only in part is refused', async () => {
  const shelf = new Map(), one = worker(ONE, ONE, shelf), two = worker(TWO, ONE, shelf); await one.install();
  await assert.rejects(two.install(), /fingerprint/); assert.equal(await one.get('src/b.js'), 'b1');
});
test('a download that broke off goes on from where it stopped', async () => {
  const shelf = new Map(), part = { ...ONE }; delete part['src/b.js']; await assert.rejects(worker(ONE, part, shelf).install()); await new Promise((r) => setTimeout(r, 5));
  const again = worker(ONE, ONE, shelf); await again.install(); assert.deepEqual(again.asked, ['src/b.js']); assert.equal(shelf.size, 3);
});

// A field with the name of a method hides it: `this.after = …` in a class that has `after()` breaks the button that calls it, and only when it is pressed.
test('no class gives its objects a field with the name of one of its own methods', () => {
  const dir = new URL('src/', WEB); let classes = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    for (const part of fs.readFileSync(new URL(f, dir), 'utf8').split(/^(?:export\s+)?class\s+/m).slice(1)) {
      const name = part.match(/^[\w$]+/)[0], end = part.search(/^\}/m), body = end < 0 ? part : part.slice(0, end); classes++;
      const methods = new Set([...body.matchAll(/^  (?:async\s+|static\s+|get\s+|set\s+|\*\s*)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1]).filter((m) => m !== 'constructor'));
      const fields = new Set([...body.matchAll(/\bthis\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)].map((m) => m[1]));
      for (const m of body.matchAll(/Object\.assign\(this,\s*\{([^}]*)\}/g)) for (const k of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][\w$]*)\s*(?::|,|$)/g)) fields.add(k[1]);
      assert.deepEqual([...methods].filter((m) => fields.has(m)), [], `${f}: class ${name}`);
    }
  }
  assert.ok(classes > 30, `only ${classes} classes were read`);
});
