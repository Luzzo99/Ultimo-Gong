// An update really done, with the career in it (android/ci/update.mjs), for what needs no phone: whatever is missing is seen, the pages still have every button that the script presses, and the older app stays apart from the others. The update itself is done on a phone that is not there, by .github/workflows/oath-android.yml. Run: node --test tests/update.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import './three.mjs';
import { lost, NAME, night, ORIGIN, person, put, SHORTS } from '../android/ci/update.mjs';
import { Page } from '../android/ci/page.mjs';
import { Career, item, VERSION } from '../web/src/career.js';
import { FOES } from '../web/src/roster.js';
import { VERSION as PAGE } from '../web/src/version.js';

const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), story = text('../android/ci/update.mjs'), older = text('../android/ci/older.sh'), flow = text('../../../.github/workflows/oath-android.yml');
const memory = (first = null) => { const m = { v: first, read: () => m.v, write: (s) => { m.v = JSON.parse(JSON.stringify(s)); } }; return m; };
const DAY = 21000, opened = (m, day = DAY) => { const c = new Career(m); c.today = () => day; return c; };
/** What the script does with the pages of the older app, done with the rules of the game. */
const played = () => { const m = memory({ v: 3, set: { quality: 1 } }), c = opened(m); c.begin({ id: 'p_rocco', name: NAME, south: true }); c.trust(); c.settle(FOES[0], { winner: 'p', how: 'KO', round: 1, time: 20 }); assert.ok(c.buy(SHORTS), 'the money of the first fight is enough'); assert.ok(c.s.purse > 0, 'and some is left'); c.s.gear.shorts = SHORTS; c.s.set.blood = true; c.save(); return m; };

test('a career that this game opens again is whole, and whatever goes missing in it has its name', () => {
  const m = played(), was = structuredClone(m.v), now = opened(m); assert.deepEqual(lost(was, now.s), []); now.save(); assert.deepEqual(lost(was, m.v), []);
  for (const [at, harm] of Object.entries({
    name: (s) => { s.name = 'Nicolo Prova'; }, south: (s) => { s.south = false; }, fights: (s) => { s.fights = 0; }, 'rec.w': (s) => { s.rec.w--; }, purse: (s) => { s.purse--; }, gems: (s) => { delete s.gems; }, own: (s) => { s.own = s.own.filter((x) => x !== SHORTS); },
    'gear.shorts': (s) => { s.gear.shorts = 't_base'; }, 'eco.d.n.wins': (s) => { s.eco.d.n = { fights: 1, ko: 1 }; }, 'set.blood': (s) => { s.set.blood = false; }, 'set.quality': (s) => { delete s.set.quality; }, beaten: (s) => { s.beaten = []; }, born: (s) => { s.born++; }, n: (s) => { s.n--; },
  })) { const s = structuredClone(was); harm(s); assert.deepEqual(lost(was, s).map(([k]) => k), [at], at); }
  assert.ok(lost(was, new Career(memory()).s).some(([k]) => k === 'name'), 'somebody else'); assert.ok(lost(was, {}).length > 20 && lost(was, null).length > 20, 'nobody at all');
});

test('midnight between the two is no loss, and hides none', () => {
  const m = played(), was = structuredClone(m.v), c = opened(m, DAY + 1), paid = c.tick(); c.save(); assert.ok(paid, 'a day has begun'); assert.equal(night(was, m.v), true); assert.equal(night(was, was), false); assert.notDeepEqual(m.v.eco.d, was.eco.d); assert.deepEqual(lost(was, m.v), []);
  const rich = { ...m.v, purse: was.purse + 150 }; assert.deepEqual(lost(was, rich), []); assert.deepEqual(lost(was, { ...rich, eco: was.eco }).map(([k]) => k), ['purse'], 'on the same day more money is as strange as less'); assert.deepEqual(lost(was, { ...m.v, purse: 0 }).map(([k]) => k), ['purse']); assert.deepEqual(lost(was, { ...m.v, name: '' }).map(([k]) => k), ['name']);
});

test('what is only in the newer one is no loss, a list may change its order, a piece of it may not go', () => {
  assert.deepEqual(lost({ a: 1, l: [1, { x: 1, y: 2 }] }, { b: 2, a: 1, l: [{ y: 2, x: 1 }, 7, 1] }), []); assert.deepEqual(lost({ l: ['a', 'a', 'b'] }, { l: ['b', 'a'] }), [['l', 'a', ['b', 'a']]]); assert.deepEqual(lost({ l: ['a'] }, {}), [['l', 'a', undefined]]);
  assert.deepEqual(lost({ l: [{ x: 1 }] }, { l: [{ x: 2 }] }), [['l', { x: 1 }, [{ x: 2 }]]]); assert.deepEqual(lost({ o: { k: null } }, { o: {} }), [['o.k', null, undefined]]); assert.deepEqual(lost({ n: 4 }, { n: 9 }), []); assert.deepEqual(lost({ n: 4 }, { n: 3 }), [['n', 4, 3]]);
});

test('who he is, in the words of the table', () => {
  const { v } = played(); assert.match(person(v, 'child'), /^Nicolò Prova, mancino, 1 incontro \(1-0-0\), \d+ monete, \d+ gemm[ae], pantaloncini «Mare lungo» comprati, sangue acceso, età detta \(meno di 14 anni\)$/); assert.equal(item(SHORTS).name, 'Mare lungo');
  assert.match(person(new Career(memory()).s, ''), /^nessun nome, destro, 0 incontri \(0-0-0\), 0 monete, .* pantaloncini t_base, sangue \S+, età mai detta$/);
});

test('the pages have still every button that the script presses, and the game what it asks for', async () => {
  const { Ui } = await import('../web/src/ui.js'), { Atlas } = await import('../web/src/atlas.js'), src = (f) => text(`../web/src/${f}`), c = new Career(played()); let html = '';
  const draw = (name, ...a) => { const app = { career: c, opt: {}, busy: () => false, home: {}, host: { strip: () => '', privacy: {} }, input: { thumbs: {} } }, o = Object.create(Ui.prototype); app.atlas = new Atlas(app); Object.assign(o, { root: { querySelector: () => null, querySelectorAll: () => [] }, app, set: (h) => { html += h; } }); o[name](...a); };
  draw('title'); draw('create', { id: 'p_rocco', name: 'X', south: true }); draw('lesson', '', 'hello'); draw('hub'); draw('career'); draw('news', 'fight', ''); draw('taught', 'fight', '', []); draw('options'); c.s.own = c.s.own.filter((x) => x !== SHORTS); c.s.gear.shorts = 't_base'; c.s.purse = 900; draw('locker', 'shorts', SHORTS); assert.ok(html.includes('data-slot="shorts"'));
  for (const [k, f] of [['after', 'ui.js'], ['prv', 'privacy.js']]) { assert.ok(src(f).includes(`btn('${k}'`), k); html += `<button data-a="${k}">`; } assert.ok(src('privacy.js').includes('`say:${k}`') && /AGES = \[[^\]]*'child'/.test(src('privacy.js')) && src('privacy.js').includes('modal prv'), 'the question about the age');
  const said = story.replaceAll('${SHORTS}', SHORTS), buttons = [...said.matchAll(/data-a="([^"$]+)"(?:\]\[data-v="([^"$]+)")?/g)]; assert.ok(new Set(buttons.map((b) => b[1])).size >= 14, 'they are still read from the script');
  for (const [, a, v] of buttons) assert.ok(v === undefined ? html.includes(`data-a="${a}"`) : html.includes(`data-a="${a}" data-v="${v}"`), `${a} ${v || ''}`); for (const p of ['create', 'home', 'career', 'shop']) assert.ok(html.includes(`data-page="${p}"`), p); assert.ok(html.includes('data-i="name"') && html.includes('data-a="guard" data-v="1" class="on"'));
  const app = ['main.js', 'app-ring.js', 'app-career.js'].map(src).join('\n'), names = new Set([...story.matchAll(/\bgong\??\.(\w+)/g)].map((m) => m[1])); assert.ok(names.size >= 7, [...names].join()); for (const k of names) assert.ok(new RegExp(`^  (get |async )?${k}\\(|this\\.${k}\\b`, 'm').test(app), `gong.${k}`); for (const m of ['menu', 'lesson', 'intro', 'fight', 'result', 'dead']) assert.ok(app.includes(`this.mode = '${m}'`) || app.includes(`mode = '${m}'`), m);
  for (const k of [...story.matchAll(/\bgong\.bout\??\.(\w+)\(/g)].map((m) => m[1])) assert.match(src('bout.js'), new RegExp(`^  ${k}\\(`, 'm'), k); for (const k of [...story.matchAll(/\bgong\.bout\.match\.(\w+)\(/g)].map((m) => m[1])) assert.match(src('sim.js'), new RegExp(`^  ${k}\\(`, 'm'), k);
  assert.match(src('career.js'), /opened\(W\?\.__oathHost\?\.save\)/, 'the career of the disk comes to the page from here'); assert.match(text('../android/app/src/main/kotlin/oath/ring/Host.kt'), /\.put\("save", save \?: JSONObject\.NULL\)/, 'word for word'); assert.ok(story.includes('window.__oathHost?.save'), 'and it is looked at by itself: the memory of the page could hide it');
  assert.ok(src('privacy.js').includes("'oath-privacy'")); assert.match(text('../web/src/version.js'), /VERSION = '[^']+'/); assert.match(src('career.js'), new RegExp(`\\bVERSION = ${VERSION}\\b`)); assert.ok(PAGE);
});

test('the page of the game is found among those of the advertisements, asked and touched; a line that falls is taken up again', async (t) => {
  const seen = [], wires = []; let up = true;
  class Wire { constructor(url) { this.url = url; this.readyState = 0; wires.push(this); queueMicrotask(() => { this.readyState = 1; this.onopen(); }); } close() { this.readyState = 3; this.onclose?.(); }
    send(d) { const { id, method, params } = JSON.parse(d), back = (o) => queueMicrotask(() => this.onmessage({ data: JSON.stringify({ id, ...o }) })); seen.push([method, params]); if (params.expression?.includes('silence')) return; if (method === 'Input.dispatchTouchEvent') return void setTimeout(() => { seen.push('answered'); back({ result: {} }); }, 5); if (method !== 'Runtime.evaluate') return back({ error: { message: 'not there' } });
      try { const v = new Function('innerWidth', 'innerHeight', `return ${params.expression}`)(400, 800); back({ result: { result: v === undefined ? { type: 'undefined' } : { value: v } } }); } catch (e) { back({ result: { exceptionDetails: { text: 'Uncaught', exception: { description: `${e.stack}` } } } }); } } }
  const was = globalThis.WebSocket; globalThis.WebSocket = Wire; t.after(() => { globalThis.WebSocket = was; }); t.mock.method(globalThis, 'fetch', async (u) => ({ json: async () => { assert.equal(u, 'http://127.0.0.1:7/json/list'); return [{ type: 'page', id: 'ad', url: 'https://ads.example/x' }, { type: 'iframe', id: 'in', url: ORIGIN }, ...(up ? [{ type: 'page', id: 'us', url: `${ORIGIN}index.html` }] : [])]; } }));
  const p = new Page(async () => 'http://127.0.0.1:7', ORIGIN); assert.equal(await p.ask((a, b) => a + b.x, 'è «', { x: '" \n' }), 'è «" \n'); assert.equal(wires[0].url, 'ws://127.0.0.1:7/devtools/page/us'); assert.equal(await p.ask(() => {}), undefined);
  await assert.rejects(p.ask(() => { throw new TypeError('no gong'); }), /^Error: in the page: TypeError: no gong$/); await assert.rejects(p.send('No.such'), /No\.such: not there/); await assert.rejects(p.send('Runtime.evaluate', { expression: 'silence' }, 0.05), /no answer in 0\.05 s/); assert.equal(wires.length, 1);
  await p.touch(0.25, 0.5); assert.deepEqual(seen.slice(-4), [['Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 100, y: 400 }] }], ['Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }], 'answered', 'answered'], 'the finger is lifted without waiting for a slow page: it would be a finger held down');
  const lost = p.send('Runtime.evaluate', { expression: 'silence' }); await new Promise((r) => setTimeout(r, 5)); wires[0].close(); await assert.rejects(lost, /the page has gone/); assert.equal(await p.ask(() => 3), 3); assert.equal(wires.length, 2); p.close(); up = false; await assert.rejects(p.ask(() => 1), /not there yet \(2 others\)/);
});

test('a phone that takes a package and never answers is asked again, one that says no is not', async (t) => {
  t.mock.method(console, 'log', () => {}); const phone = (...answers) => { const calls = [], ask = async ([a, ...b], o) => { calls.push([a, ...b].join(' ') + (o ? ` (${o.seconds})` : '')); return { out: a === 'install' ? answers.shift() : a === 'shell' ? 'package:/system/framework/framework-res.apk\n' : '', err: '' }; }; return { calls, ask }; }, wait = ['wait-for-device', 'shell pm path android'];
  const deaf = phone('', 'Performing Streamed Install\nSuccess\n'); assert.equal((await put('x.apk', false, deaf.ask)).ok, true); assert.deepEqual(deaf.calls, ['install -t x.apk (120)', ...wait, 'install -r -t x.apk (180)'], 'the first time it may have gone in after all: so on top of it');
  const mute = phone('', '', 'Performing Streamed Install\n'), no = await put('x.apk', true, mute.ask); assert.equal(no.ok, false); assert.match(no.said, /^Performing Streamed Install after 300 s/); assert.deepEqual(mute.calls, ['install -r -t x.apk (120)', ...wait, 'install -r -t x.apk (180)', ...wait, 'install -r -t x.apk (300)']);
  const key = phone('Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: x]\n'); assert.deepEqual(await put('x.apk', true, key.ask), { ok: false, said: 'Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: x]' }); assert.equal(key.calls.length, 1); assert.ok(!/adb\(\['install'/.test(story), 'nobody goes round it');
  // The other test of its own phone does the same, by the hand of bash.
  const give = text('../android/ci/give.sh'), dir = fs.mkdtempSync(`${os.tmpdir()}/give-`); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const f of ['emulator', 'loop', 'proof']) { const s = text(`../android/ci/${f}.sh`); assert.ok(!s.includes('adb install') && s.includes('\n. "$(dirname "$0")/give.sh"') && / give "[^"]+" "\$\w+" "\$out\/[\w-]+\.txt"/.test(s), `nor round this: ${f}`); }
  const bash = (...answers) => { fs.rmSync(`${dir}/calls`, { force: true }); const r = spawnSync('bash', ['-c', `says=("$@"); n=0; timeout() { echo "$*" >> "$D/calls"; shift; "$@"; }; adb() { case $1 in install) printf %s "\${says[n++]}";; shell) echo package:/system/framework/framework-res.apk;; esac; }\n${give}\ngive Somebody x.apk "$D/said" $F > /dev/null; echo $?`, 'give', ...answers], { env: { PATH: process.env.PATH, D: dir, F: '-r' }, encoding: 'utf8' }); return [r.stdout.trim(), fs.readFileSync(`${dir}/calls`, 'utf8').trim().split('\n').filter((l) => / install /.test(l)).map((l) => +l.split(' ')[0]), fs.readFileSync(`${dir}/said`, 'utf8').trim()]; };
  assert.deepEqual(bash('Success\n'), ['0', [120], 'Success']); assert.deepEqual(bash('', 'Success\n'), ['0', [120, 180], 'Success']); assert.deepEqual(bash('Failure [INSTALL_FAILED_X]\n', 'Success\n'), ['1', [120], 'Failure [INSTALL_FAILED_X]']); assert.deepEqual(bash('', '', ''), ['1', [120, 180, 300], 'after 300 s it had said neither yes nor no']); assert.match(fs.readFileSync(`${dir}/calls`, 'utf8'), /^120 adb install -r x\.apk\n/, 'with the flags that were asked for');
});

test('the older app is of a commit named whole, in one place, and nobody can take its package for another', () => {
  const [commit] = older.match(/\b[0-9a-f]{40}\b/g); assert.equal([older, story, flow].join('\n').split(commit.slice(0, 7)).length - 1, 1); const name = older.match(/to=\$PWD\/app\/build\/outputs\/apk\/(\S+\.apk)/)[1].replace('${commit::7}', commit.slice(0, 7)); assert.match(name, /^older\/[\w-]+\.apk$/);
  assert.ok(!/-debug\.apk$|-proof\.apk$|androidTest/.test(name)); assert.ok(story.includes("one('older', '.apk')") && story.includes("one('debug', '-debug.apk')")); assert.ok(flow.indexOf('bash ci/older.sh') > flow.indexOf('bash ci/loop.sh packages') && flow.indexOf('bash ci/older.sh') < flow.indexOf('actions/cache/save@'), 'after the count of the packages, before they are put away');
  const [, given] = older.match(/ dump packagename "\$new".*\n.*assembleDebug \$\{name:\+"-P([\w.]+)=\$name"\}/); assert.match(text('../android/gradle.properties'), new RegExp(`^${given.replaceAll('.', '\\.')}=\\S+$`, 'm'), 'the day the game gets a name of its own, the older one gets it too: two names are two apps');
});

test('its job is one of those that the photographs wait for, and what a person reads is Italian, without long dashes', () => {
  assert.match(flow, /^  pictures:\n(?:    .*\n)*?    needs: \[[^\]]*\bupdate\b[^\]]*\]$/m); const job = flow.split(/^  update:\n/m)[1].split(/^  \w+:\n/m)[0]; assert.match(job, /name: oath-android-api-36-update\n/); assert.ok(job.includes('run: bash ci/phone.sh 36 update') && !/secrets\.|continue-on-error/.test(job));
  const minutes = +job.match(/timeout-minutes: (\d+)/)[1], [by, left] = text('../android/ci/phone.sh').match(/"\$expect" = update \]; then within (\d+) node ci\/update\.mjs \$\(\((\d+) - SECONDS\)\)/).slice(1).map(Number); assert.ok(left <= (minutes - 4) * 60 && left < by && by <= (minutes - 2) * 60, 'the script ends before it is stopped, and is stopped before GitHub ends it: somebody can always say why'); assert.ok(!/[—–]/.test(story + job));
  for (const [k, file] of [['loop', 'prova-1'], ['update', 'aggiornamento']]) { const said = flow.split(new RegExp(`^  ${k}:\\n`, 'm'))[1].split(/^  \w+:\n/m)[0].split('name: Say how it went')[1]; assert.ok(said.includes('echo "::notice title=$t ') && said.includes(`cat out/${file}.txt; } 2> /dev/null | note)`), `${k}: what it found is in a note too, or nobody can read it from far away`); }
});
