// What a run on the machines of GitHub says when something goes wrong (tests/annotate.mjs); and that it runs everything, on a machine that costs nothing, without secrets (.github/workflows/oath-tests.yml), what needs a browser too (oath-look.yml).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SAYS = fileURLToPath(new URL('annotate.mjs', import.meta.url)), YML = new URL('../../../.github/workflows/oath-tests.yml', import.meta.url), TEST = "import test from 'node:test'; import assert from 'node:assert/strict';\n";
/** Runs these files, that are nobody's: how it ends, what it says, what goes in the summary of the page. */
function run(files) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'oath-'))), sum = path.join(dir, 'sum.md'), cwd = path.join(dir, 'game'); try {
    fs.mkdirSync(cwd); for (const [f, t] of Object.entries(files)) fs.writeFileSync(path.join(cwd, `${f}.test.mjs`), t);
    const r = spawnSync(process.execPath, ['--test', `--test-reporter=${SAYS}`, '--test-reporter-destination=stdout', ...Object.keys(files).map((f) => `${f}.test.mjs`)], { cwd, env: { PATH: process.env.PATH, GITHUB_WORKSPACE: dir, GITHUB_STEP_SUMMARY: sum }, encoding: 'utf8' });
    return { code: r.status, says: r.stdout.trim().split('\n'), sum: fs.readFileSync(sum, 'utf8') };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const FINE = `${TEST}test('fine', () => {}); test('in two', async (t) => { await t.test('first', () => {}); await t.test('second', () => {}); });`;

test('all well: how many files, how many tests, and not one error', () => {
  const r = run({ fine: FINE, too: `${TEST}test('fine too', () => { console.log('::error::said by a test'); });` }); assert.equal(r.code, 0); assert.deepEqual(r.says, ['file: 2, prove passate: 5, prove fallite: 0']);
  assert.match(r.sum, /\| file \| 2 \|\n\| prove passate \| 5 \|\n\| prove fallite \| 0 \|\n$/);
});

test('one error for each test that fails, on its line of its file, with why; the one that only holds it is not said again', () => {
  const r = run({ fine: FINE, bad: `${TEST}test('100% of it, here: and there', () => {\n  assert.equal(7, 4, 'seven\\nis not four');\n});\ntest('in two', async (t) => { await t.test('inside', () => { throw new Error('broken'); }); });` }); assert.equal(r.code, 1);
  assert.deepEqual(r.says, ['::error file=game/bad.test.mjs,line=2::100%25 of it, here: and there%0Aseven%0Ais not four%0A7 !== 4', '::error file=game/bad.test.mjs,line=5::inside%0Abroken', 'file: 2, prove passate: 4, prove fallite: 3']);
  assert.match(r.sum, /\| prove fallite \| 3 \|\n\nQueste non vanno:\n\n- `bad\.test\.mjs:2` 100% of it, here: and there\n- `bad\.test\.mjs:5` inside\n$/);
});

test('a test that is skipped, a file without tests and one that does not get to its end are never a green; and of the last it is said in which test it has stopped', () => {
  for (const [name, text, says, count, line] of [['skipped', `${FINE} test('not today', { skip: 'no wind' }, () => {});`, 'not today%0Asaltata: no wind', 'prove passate: 4, prove fallite: 0, prove saltate: 1'], ['todo', `${FINE} test('one day', { todo: true }, () => {});`, 'one day%0Asaltata', 'prove passate: 4, prove fallite: 0, prove saltate: 1'],
    ['empty', 'export {};', 'empty.test.mjs%0Ain questo file non è girata nessuna prova', 'prove passate: 0, prove fallite: 0, file senza nessuna prova: 1'], ['gone', `${TEST}test('it leaves', () => process.exit(0));`, 'gone.test.mjs%0Ain questo file non è girata nessuna prova', 'prove passate: 0, prove fallite: 0, file senza nessuna prova: 1'],
    ['lost', "import './nobody.mjs';", 'lost.test.mjs%0Atest failed%0Ail file non è arrivato in fondo: il perché è nel testo delle prove', 'prove passate: 0, prove fallite: 1'],
    ['left', `${FINE}\ntest('holds', async (t) => { await t.test('goes', () => {});\nawait t.test('it leaves', async () => { await new Promise((r) => setTimeout(r, 50)); process.exit(3); }); }); test('after', () => {});`, 'it leaves%0Atest failed%0Ail file non è arrivato in fondo: si è fermato in questa prova', 'prove passate: 5, prove fallite: 1', 4]]) {
    const r = run({ [name]: text }); assert.equal(r.code, 1, name); assert.equal(r.says.length, 2, name); assert.match(r.says[0], new RegExp(`^::error file=game/${name}\\.test\\.mjs,line=${line ?? '\\d+'}::`)); assert.equal(r.says[0].split('::').slice(2).join('::'), says); assert.equal(r.says[1], `file: 1, ${count}`); assert.ok(r.sum.includes(`\`${name}.test.mjs`), name);
  }
});

test('at every push all of them run, on the free machine, with no secret and no program of strangers', { skip: !fs.existsSync(YML) }, () => {
  const y = fs.readFileSync(YML, 'utf8').replace(/(^|\s)#.*$/gm, ''), all = (re) => [...y.matchAll(re)].map((m) => m[1].trim());
  assert.deepEqual(all(/runs-on:(.+)/g), ['ubuntu-latest']); assert.deepEqual(all(/uses: *([^@\s]+)@v\d+\s/g), ['actions/checkout', 'actions/setup-node']); assert.equal(all(/(uses:)/g).length, 2); assert.deepEqual(all(/permissions:\n((?: +.+\n)+)/g), ['contents: read']); assert.equal(all(/(permissions:)/g).length, 1);
  assert.match(y, /branches: \[claude\/oath-commerciale\]\n/); assert.match(y, /- games\/ultimo-gong\/\*\*\n\s+- \.github\/workflows\/oath-\*\.yml\s/); assert.match(y, /node-version: 22\n/); assert.match(y, /node --test [^|&;]*\.\/tests\/annotate\.mjs [^|&;]*tests\/\*\.test\.mjs\s*$/);
  assert.ok(!/secret|token|continue-on-error|\bif:|\|\||set \+e|skip-pattern|name-pattern|test-only|large/i.test(y));
});

const LOOK = new URL('../../../.github/workflows/oath-look.yml', import.meta.url), text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
/** The machines that oath-look.yml asks for, as GitHub counts them: each part at each group of screens, and then the ones that are written one by one. sizes and each: what the expressions of the file give to that machine; they are the language of a page, and startsWith() too. */
const machines = (y) => {
  const list = (k) => new RegExp(`^ +${k}: \\[(.+)\\]`, 'm').exec(y)[1].split(', '), one = (k) => new Function('matrix', 'startsWith', `return ${new RegExp(`^ +${k}: \\$\\{\\{ (.+) \\}\\}`, 'm').exec(y)[1]}`), sizes = one('SIZES'), each = one('EACH'), begins = (a, b) => a.startsWith(b);
  const all = [...list('browser').flatMap((browser) => list('screens').flatMap((screens) => list('part').map((part) => ({ browser, screens, part })))), ...[...y.matchAll(/^ +- \{ browser: (\w+), screens: (\w+), part: ([\w-]+) \}$/gm)].map(([, browser, screens, part]) => ({ browser, screens, part }))];
  return all.map((m) => ({ ...m, sizes: sizes(m, begins).split(' '), each: +each(m, begins) }));
};
test('what is touched in a browser runs there too, every part of it, and none has been forgotten', { skip: !fs.existsSync(LOOK) }, () => {
  const y = fs.readFileSync(LOOK, 'utf8'), some = (s, re) => [...s.matchAll(re)].map((m) => m[1]), [touch, pictures] = y.split(/\n  pictures:\n/), M = machines(y);
  const all = [...some(text('career.mjs'), /\bpart\('(\w+)'\)/g).map((x) => `career-${x}`), ...['closed', 'falls'].flatMap((f) => some(text(`${f}.mjs`).split('\nconst PARTS = {\n')[1], /^  async (\w+)\(\) \{$/gm).map((x) => `${f}-${x}`)), 'lesson-all', ...new Set(some(text('lesson.mjs'), /part === '(\w+)'/g).map((x) => `lesson-${x}`)), 'tour-ios', 'tour-android']; assert.ok(all.length > 15, `${all}`);
  const does = (browser, part) => M.filter((m) => m.browser === browser && m.part === part).flatMap((m) => m.sizes).sort(), six = ['320x568', '360x640', '390x844', '568x320', '768x1024', '844x390'], safari = [...all.filter((x) => x.startsWith('career-')), 'tour-ios', 'falls-card', 'falls-ends', 'falls-least'];
  assert.deepEqual([...new Set(M.map((m) => m.part))].sort(), [...all].sort(), 'and no part that is not there any more'); for (const part of all) { assert.deepEqual(does('chromium', part), six, `${part}: from the smallest phone to a tablet, upright and on its side, once each`); assert.deepEqual(does('webkit', part), safari.includes(part) ? ['390x844', '844x390'] : [], `${part}: what an iPhone does`); }
  assert.deepEqual([...new Set(some(y, /runs-on: (.+)/g))], ['ubuntu-24.04']); assert.ok(!/secrets\.|continue-on-error|gh release/.test(y)); assert.deepEqual([some(touch, /(contents: \w+)/g), some(pictures, /(contents: \w+)/g)], [['contents: read'], ['contents: write']]);
  const [job, before] = some(touch, /timeout-minutes: (\d+)/g).map(Number); for (const m of M) assert.ok(job > before + m.sizes.length * (m.each + 0.5), `${m.part}, ${m.screens}: there is time for all the sizes, and to say what went wrong`); assert.ok(M.filter((m) => m.part.startsWith('tour-')).every((m) => m.sizes.length === 1 && m.each === 45), 'the tours are long');
  for (const s of ['name: ${{ matrix.part }}, ${{ matrix.browser }}, ${{ matrix.screens }}', 'name: oath-look-${{ matrix.browser }}-${{ matrix.part }}-${{ matrix.screens }}']) assert.ok(y.includes(s), 'what one machine says and leaves is not taken for what another does'); assert.equal(new Set(M.map((m) => [m.browser, m.part, m.screens].join())).size, M.length);
});
test('each machine calls the right check with the right words, at every size even after one that has gone badly, and says that it did', { skip: !fs.existsSync(LOOK) }, () => {
  const step = /\n      - name: Touch it\n        run: \|\n((?: {10}.*\n)+)/.exec(fs.readFileSync(LOOK, 'utf8'))[1].replace(/^ {10}/gm, ''), dir = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'oath-'))), bin = path.join(dir, 'bin'); try {
    fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'node'), '#!/bin/bash\necho "$*"\n[[ "$*" != *"$BAD"* ]]\n', { mode: 0o755 }); fs.writeFileSync(path.join(bin, 'timeout'), '#!/bin/bash\necho "$1 $2 $3"; shift 3; exec "$@"\n', { mode: 0o755 });
    const go = (part, SIZES, EACH, BAD = 'nothing') => { const r = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', step.replace('${{ matrix.part }}', part)], { env: { PATH: `${bin}:${process.env.PATH}`, RUNNER_TEMP: dir, SIZES, EACH, BAD }, encoding: 'utf8' }), said = fs.readFileSync(path.join(dir, 'said.txt'), 'utf8'); assert.equal(said, r.stdout, 'the same goes into the notes'); return [r.status, said.replaceAll(dir, '').replace(/^ {3}\d+ s$/gm, 'took').trim().split('\n')]; };
    assert.deepEqual(go('tour-ios', '568x320', '45'), [0, ['== 568x320', '-k 30 45m', 'tests/tour.mjs ios 568 320 /look', 'took']]); assert.deepEqual(go('closed-turn', '390x844', '25'), [0, ['== 390x844', '-k 30 25m', 'tests/closed.mjs turn 390 844 /look', 'took']]);
    assert.deepEqual(go('career-shop', '390x844 844x390', '25', '390 844'), [1, ['== 390x844', '-k 30 25m', 'tests/career.mjs 390 844 /look shop', 'FAIL at 390x844 (1; 124 or 137: it was hanging)', 'took', '== 844x390', '-k 30 25m', 'tests/career.mjs 844 390 /look shop', 'took']]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

const GET = fileURLToPath(new URL('../tools/browser.sh', import.meta.url));
/** A machine on which nothing is true: its programs write down how they were called. first, second: what the installation does the first and the second time. */
function install(first, second, ...more) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(tmpdir(), 'oath-'))), bin = path.join(dir, 'bin'), said = path.join(dir, 'said'); try {
    fs.mkdirSync(bin); const make = (f, t) => fs.writeFileSync(path.join(bin, f), `#!/bin/bash\necho "${f} $*" >> "${said}"\n${t}\n`, { mode: 0o755 });
    make('npm', ''); make('sudo', ''); make('playwright', `if [ -e "${dir}/again" ]; then ${second}; else : > "${dir}/again"; ${first}; fi`); const t = Date.now();
    const r = spawnSync('bash', [GET, ...more], { env: { PATH: `${bin}:${process.env.PATH}`, PLAYWRIGHT: '1.2.3', FIRST: '2', SECOND: '2' }, encoding: 'utf8' }); return { code: r.status, s: (Date.now() - t) / 1000, did: fs.readFileSync(said, 'utf8').trim().split('\n'), says: r.stdout };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
test('a mirror that stops half way does not take a check with it: the browser is asked again from another one, and only twice', () => {
  const one = ['npm install --global --no-audit --no-fund playwright@1.2.3', 'playwright install --with-deps webkit'], put = ['sudo pkill -9 -x apt-get', 'sudo pkill -9 -x dpkg', 'sudo dpkg --configure -a'], mirror = fs.existsSync('/etc/apt/apt-mirrors.txt') ? ['sudo sed -i /azure/d /etc/apt/apt-mirrors.txt'] : [];
  let r = install('exit 0', 'exit 9', 'webkit'); assert.deepEqual([r.code, r.did], [0, one], 'all well: once');
  for (const bad of ['sleep 60', 'exit 1']) { r = install(bad, 'exit 0', 'webkit'); assert.deepEqual([r.code, r.did], [0, [...one, ...put, ...mirror, ...one]], bad); assert.match(r.says, bad === 'exit 1' ? /end \(1; / : /end \(124; /); assert.ok(r.s < 30, `${r.s} s`); }
  for (const [bad, code] of [['sleep 60', 124], ['exit 1', 1]]) assert.equal(install(bad, bad, 'webkit').code, code, 'and if it goes badly again, the step is red');
  assert.deepEqual(install('exit 0', 'exit 9', 'chromium', 'bash', 'nobody-has-this').did.slice(1), ['playwright install --with-deps --only-shell chromium', 'sudo apt-get install -y -qq nobody-has-this'], 'Chromium without its window; and of the other programs only what is not there');
});
