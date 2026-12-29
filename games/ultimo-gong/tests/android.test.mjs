// The app for Android, for what can be looked at without its tools: whether it keeps to docs/PONTE.md, what it asks of the phone, whose ids are in it. Its own tests are in android/. Run: node --test tests/android.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

const APP = new URL('../android/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, APP), 'utf8'), raw = (f) => fs.readFileSync(new URL(f, APP));
const tree = (d) => fs.readdirSync(new URL(d, APP), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? tree(`${d}${e.name}/`) : [`${d}${e.name}`]);
const MAIN = 'app/src/main/', code = tree(MAIN).filter((f) => /\.(kt|java)$/.test(f)).map(read).join('\n'), manifest = read(`${MAIN}AndroidManifest.xml`), doc = fs.readFileSync(new URL('../docs/PONTE.md', import.meta.url), 'utf8');
const settings = Object.fromEntries([...read('gradle.properties').matchAll(/^([\w.]+)=(.*)$/gm)].map((m) => [m[1], m[2].trim()])), TEST = 'ca-app-pub-3940256099942544'; // the publisher of Google's PUBLIC TEST ids

test('every operation and every event of the contract is in the app', () => {
  const ops = [...doc.split('## 3. Operazioni')[1].split('## 4.')[0].matchAll(/^\| `(\w+\.\w+)` \|/gm)].map((m) => m[1]); assert.ok(ops.length >= 24, String(ops.length));
  for (const op of ops) assert.ok(code.includes(`router.on("${op}")`), op);
  for (const ev of ['app.back', 'app.pause', 'app.resume', 'app.insets', 'ads.state', 'ads.open', 'ads.close', 'ads.banner', 'store.update']) assert.ok(code.includes(`tell("${ev}"`) || code.includes(`"${ev}"`), ev);
  const said = doc.match(/^Codici d'errore: (.*)$/m)[1].match(/\w+/g), known = code.match(/enum class Code \{ ([A-Z, ]+);/)[1].toLowerCase().split(', '); assert.deepEqual([...known].sort(), [...said].sort());
});

test('it pays and gives nothing: to confirm and to use up a purchase is for the server', () => { assert.ok(!/acknowledgePurchase|consumeAsync|AcknowledgePurchaseParams|ConsumeParams/.test(code)); assert.ok(code.includes('setObfuscatedAccountId(account)')); });

test('there is a right type for every kind of file of the game', () => {
  const kinds = new Set([...code.match(/fun kind\(path[\s\S]*?\n    \}/)[0].matchAll(/"(\w+)"(?=[^\n;]*->)/g)].map((m) => m[1])), web = new URL('../web/', import.meta.url), all = fs.readdirSync(web, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => path.extname(e.name).slice(1));
  for (const k of new Set(all)) assert.ok(kinds.has(k), k); assert.ok(all.length > 100);
});

test('the ids of the owner are his, and Google’s test ones are only in the build for whoever makes the game', () => {
  assert.ok(!/ca-app-pub-\d/.test(code), 'an id inside the code'); assert.ok(!/ca-app-pub-\d/.test(manifest)); assert.ok(manifest.includes('android:value="${admobApp}"'));
  for (const k of ['app', 'inter', 'reward', 'banner']) { const v = settings[`oath.admob.${k}`]; assert.equal(typeof v, 'string', k); assert.ok(!v.includes(TEST), k); assert.match(v, k === 'app' ? /^(ca-app-pub-\d{16}~\d{10})?$/ : k === 'banner' ? /^(no|ca-app-pub-\d{16}\/\d{10})?$/ : /^(ca-app-pub-\d{16}\/\d{10})?$/, k); }
  assert.match(settings['oath.versionCode'], /^[1-9]\d*$/); assert.match(settings['oath.versionName'], /^\d+\.\d+(\.\d+)?$/); assert.match(settings['oath.applicationId'], /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/);
  const skip = fs.readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split('\n'); for (const f of ['android/keystore.properties', 'android/app/google-services.json', 'android/local.properties', '*.jks', '*.keystore']) assert.ok(skip.includes(f), f);
  assert.deepEqual([...read('keystore.properties.example').matchAll(/^(\w+)=(.*)$/gm)].map((m) => [m[1], m[2]]), ['storeFile', 'storePassword', 'keyAlias', 'keyPassword'].map((k) => [k, '']));
});

test('what it asks of the phone, and what goes into the copy of the phone', () => {
  assert.deepEqual([...manifest.matchAll(/<uses-permission android:name="([^"]+)"/g)].map((m) => m[1]), ['android.permission.INTERNET', 'android.permission.VIBRATE', 'com.google.android.gms.permission.AD_ID']);
  assert.ok(!/screenOrientation|debuggable|usesCleartextTraffic="true"/.test(manifest)); for (const k of ['orientation', 'screenSize', 'smallestScreenSize', 'screenLayout', 'density', 'fontScale', 'fontWeightAdjustment', 'grammaticalGender', 'keyboard', 'keyboardHidden', 'uiMode']) assert.match(manifest, new RegExp(`configChanges="[^"]*\\b${k}\\b`), k);
  for (const k of ['firebase_analytics_collection_enabled', 'google_analytics_adid_collection_enabled', 'google_analytics_default_allow_ad_personalization_signals']) assert.ok(manifest.includes(`android:name="${k}" android:value="false"`), k);
  const name = code.match(/const val NAME = "([^"]+)"/)[1]; for (const f of ['backup', 'backup_before_12']) { const x = read(`${MAIN}res/xml/${f}.xml`), l = [...x.matchAll(/<include domain="(\w+)" path="([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`); assert.deepEqual([...new Set(l)], [`file:${name}`], f); }
});

test('the game is on the screen once, and a page that began from an older copy does not write over a newer career', () => {
  assert.match(code, /if \(!isTaskRoot && intent\.action == Intent\.ACTION_MAIN && intent\.hasCategory\(Intent\.CATEGORY_LAUNCHER\)\) return finish\(\)/); assert.match(code, /router\.on\("app\.save"\)[^\n]*\n[^\n]*!SaveStore\.goesOn\(career, t\)/);
});

test('with another density of the screen the page, the edges and the strip are measured again, and the page hears its edges', () => {
  const told = code.match(/override fun onConfigurationChanged\([\s\S]*?\n    \}/)[0]; assert.match(told, /super\.onConfigurationChanged\(newConfig\)/); assert.match(told, /if \(d == density\) return[\s\S]*page\.dense\(\)[\s\S]*edges\.again\(\)/);
  assert.match(code, /edges = Edges\(this\) \{ router\.tell\("app\.insets", it\); page\.renew\(\); ads\.lay\(\) \}/); assert.match(code, /fun again\(\) \{ spare\(root\); told\(/); assert.match(doc, /`app\.insets` [^\n]*densità/);
  assert.match(read('app/src/androidTest/kotlin/oath/ring/GameTest.kt'), /dense\(p, "[^"]+", 640, 1024, 100, false\)[^\n]*dense\(p, "[^"]+", 800, 1280, 80, true\)/); // in the hand, and from the settings
});

test('the ads fetched under a choice are thrown away with it, and the form of the consent can wait for the menu', () => {
  assert.match(code, /consent = Consent\(this\) \{ ads\.forget\(\) \}/); const c = code.slice(code.indexOf('class Consent(')); assert.match(c, /showPrivacyOptionsForm\(activity\) \{ e -> if \(e == null\) \{ changed\(\);/); assert.match(c, /if \(form && activity\.awake\)[^\n]*if \(due\) changed\(\)/); assert.match(c, /put\("form", waits\)/);
  assert.match(code, /if \(age != this\.age\) \{[^}]*forget\(\) \}/);
});

// The test of Google's test adverts (GameTest.theAdverts) runs only on a machine of GitHub, half an hour at a time. What can be wrong in it without a phone is looked for here.
const PROVE = 'app/src/androidTest/kotlin/oath/ring/', adverts = read(`${PROVE}Adverts.kt`), way = read(`${PROVE}GameTest.kt`), spoken = (s) => s.replace(/\\(.)/g, '$1');

test('what that test does to the consent is looked at only by a copy to try, and nobody else does it', () => {
  for (const n of ['asIfInEurope', 'asIfAllowed']) {
    const l = code.split('\n').filter((x) => x.includes(n)), kept = l.filter((x) => new RegExp(`^\\s*var ${n}\\b`).test(x)), read = l.filter((x) => !kept.includes(x)); assert.equal(kept.length, 1, n); assert.equal(read.length, 1, `${n}: looked at in one place`);
    assert.match(read[0], new RegExp(`BuildConfig\\.DEBUG( &&|\\)) ${n}\\b`)); assert.ok(!new RegExp(`${n}\\s*=(?!=)`).test(read[0]), `${n}: written by the app`); assert.ok(adverts.includes(`Consent.${n} = `), n);
  }
  const g = read('app/build.gradle.kts'); assert.ok(!/testBuildType|isDebuggable/.test(g), 'the test opens the copy to try, and only that one has BuildConfig.DEBUG'); assert.match(g, /debug \{ ads\(AdIds\.TEST\) \}/); assert.match(code, /MobileAds\.initialize\([^\n]*BuildConfig\.AD_APP/);
});

test('that test goes by itself, and the other two without it', () => {
  assert.match(way, /@Test fun theAdverts\(\) \{\s*assumeTrue\("[^"]+", expect == "ads"\)/); assert.match(way, /@Test fun theWholeWay\(\) \{\s*assumeTrue\("[^"]+", expect != "ads"\)/);
  const sh = read('ci/emulator.sh'); assert.ok(sh.includes('which=(-e notClass oath.ring.GameTest#theAdverts)')); assert.match(sh, /"\$expect" != ads \] \|\| \{[^\n]*which=\(-e class oath\.ring\.GameTest#theAdverts /);
});

test('a phone that stops in the middle of it is noticed, and what had been seen until then is not lost', () => {
  const sh = read('ci/emulator.sh'), up = read('ci/phone.sh'); assert.match(sh, /"\$expect" != ads \] \|\| \{[^\n]*quiet=360;/); assert.match(sh, /; quiet=0; ear=$/m); assert.match(sh, /exit 9$/m); assert.match(way, /expect == "ads"\); watch\(\);/);
  assert.match(up, /^SECONDS=\$\{SPENT:-0\}/m); assert.match(up, /^if \[ \$whole = 9 \]; then$/m); assert.match(up, /SPENT=\$SECONDS exec bash ci\/phone\.sh "\$api" "\$expect"/); assert.match(up, /^ {2}no=; \[ -z "\$\{SPENT:-\}" \] \|\| no=/m); // it begins again once, and not for ever
  // The table is made again from the log: each row, with the name that it has in the test, and nothing else of what is written there.
  const rows = ['telefono finto', 'annuncio in grande', ...[...way.matchAll(/\bsee\(g, "(\w)", "([^"]+)"/g)].map((m) => `${m[1]}. ${m[2]}`)], line = (s) => `12-28 23:30:20.683 I/Oath    ( 2500): ${s}\n`; assert.equal(rows.length, 9);
  const r = execFileSync('sed', ['-nE', /sed -nE '(.+)' "\$out\/heard\.txt"/.exec(sh)[1]], { encoding: 'utf8', input: ['a begins, consenso: 1425 s left', 'to close it: tasto indietro', 'b2-annuncio: AdActivity, [Test Ad]', ...rows.map((n) => `${n}: gemme 0 → 2; dice: «Preso»`)].map(line).join('') });
  assert.deepEqual(r.trim().split('\n'), rows.map((n) => `${n} | gemme 0 → 2; dice: «Preso»`));
});

test('a phone that closes by itself leaves behind what the test had written and its pictures, and is not taken for a test that has failed', () => {
  const t = fs.mkdtempSync(path.join(tmpdir(), 'oath-')), put = (f, s = '') => { const p = path.join(t, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, { mode: 0o755 }); }, there = (f) => fs.readFileSync(path.join(t, 'out', f), 'utf8'); try {
    // An adb made for this: it has a log and a picture, and when the picture has been taken off the phone goes away. The clock of the script runs fast.
    for (const f of ['debug/app-debug.apk', 'androidTest/debug/app-debug-androidTest.apk']) put(`app/build/outputs/apk/${f}`); put('sdk/build-tools/1/aapt2', '#!/bin/sh\necho it.prova\n'); put('bin/sleep', '#!/bin/sh\nexec /bin/sleep 0.1\n'); put('bin/timeout', '#!/bin/sh\nshift; exec "$@"\n'); put('phone/files/pictures/b2-annuncio.png', 'Test Ad');
    put('said', ['telefono finto: Android API 36', 'a begins, consenso; 1425 s left', 'a. consenso: annunci permessi (3 s)', 'b begins, video; 1400 s left', 'b2-annuncio: AdActivity, [Test Ad]'].map((l) => `12-28 23:30:20.683 I/Oath    ( 2500): ${l}\n`).join(''));
    put('bin/adb', `#!/bin/sh
[ ! -f gone ] || { echo 'error: no devices/emulators found' >&2; exit 1; }
case "$*" in
  'install '*) echo Success;; 'logcat '*-d*) cat said;; exec-out*) tar cf - -C phone files/pictures;;
  *'am instrument'*) echo 'INSTRUMENTATION_STATUS_CODE: 1'; [ -z "$END" ] || { printf 'INSTRUMENTATION_RESULT: stream=\\n\\n%s\\n' "$END"; exit; }; i=0; while [ ! -s out/pictures/b2-annuncio.png ] && [ $i -lt 200 ]; do /bin/sleep 0.1; i=$((i + 1)); done; /bin/sleep 0.3; : > gone;;
esac
`);
    const run = (END) => spawnSync('bash', [fileURLToPath(new URL('ci/emulator.sh', APP)), 'ads', '600'], { cwd: t, env: { ...process.env, PATH: `${path.join(t, 'bin')}:${process.env.PATH}`, ANDROID_HOME: path.join(t, 'sdk'), END }, encoding: 'utf8', timeout: 60_000 });
    let r = run('OK (1 test)'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.ok(!r.stdout.includes('::')); r = run('There was 1 failure:'); assert.equal(r.status, 1, r.stdout + r.stderr); assert.ok(!r.stdout.includes('::'));
    r = run(''); assert.equal(r.status, 9, r.stdout + r.stderr); assert.match(r.stdout, /^::warning::[^\n]*no devices\/emulators found[^\n]*b2-annuncio: AdActivity, \[Test Ad\]/m); assert.equal(there('pictures/b2-annuncio.png'), 'Test Ad');
    assert.deepEqual(there('numbers.txt').trim().split('\n'), ['telefono finto | Android API 36', 'a. consenso | annunci permessi (3 s)', 'la prova | NON VISTO il resto: il telefono finto si è chiuso da solo']);
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
});

test('what it asks of the page is JavaScript, and what it touches is in the pages', () => {
  const src = new URL('../web/src/', import.meta.url), web = fs.readdirSync(src).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL(f, src), 'utf8')).join('\n'), both = `${adverts}\n${way.slice(way.indexOf('// ---- the test adverts of Google'))}`;
  const said = Object.fromEntries([...adverts.matchAll(/const val (\w+) = "((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], spoken(m[2])])), { VIDEO, NO, ...js } = said; assert.ok(Object.keys(js).length >= 13); for (const k in js) assert.doesNotThrow(() => new vm.Script(`(${js[k]})`), k);
  const buttons = new Set([...both.matchAll(/\[data-a=(\w+)\]/g)].map((m) => m[1])); assert.deepEqual([...buttons].sort(), ['after', 'koVideo', 'options', 'privacy', 'prizes', 'prv', 'rank', 'resume', 'watch']); for (const a of buttons) assert.match(web, new RegExp(`data-a="${a}"|(btn|go)\\('${a}'|\\['${a}', [A-Z]`), a);
  assert.equal(VIDEO, '[data-a=watch][data-v=video]'); assert.ok(web.includes('data-a="watch" data-v="${x.kind}"')); assert.ok(web.includes("btn('prv', L.bands[k], 'wide', `say:${k}`)")); assert.ok(web.includes("btn('prv', P.ads, 'ghost wide', 'ads')")); for (const c of ['class="purse"', 'class="head', "'prv'"]) assert.ok(web.includes(c), c);
  const names = new Set([...both.matchAll(/\bgong((?:\??\.\w+)+)/g)].flatMap((m) => m[1].match(/\w+/g))); assert.ok(names.size > 25, String(names.size)); for (const n of [...names, 'claims', 'knockdown', 'downsRound', 'toPages', 'hub']) assert.ok(new RegExp(`\\b${n}\\b`).test(web), n);
  for (const w of ['Preso', 'non è arrivato alla fine']) assert.ok(both.includes(w) && web.includes(w), w);
});

test('a line that the page says a second time, the same as before, is heard a second time: the browser of a telephone does not touch a text that is written again as it was', () => {
  let text = '', hear = () => {}; const t = { get textContent() { return text; }, set textContent(v) { if (v !== text) { text = v; hear(); } }, classList: { add() {}, remove() {}, contains: () => true } }, toast = /^ {2}(toast\(text\) \{.*\})$/m.exec(fs.readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8'))[1];
  const w = vm.createContext({ document: { getElementById: () => t }, oathNative: {}, MutationObserver: class { constructor(f) { hear = f; } observe() {} }, setTimeout() {}, clearTimeout() {} }); w.window = w; vm.runInContext(`const $ = (id) => document.getElementById(id); window.gong = { ${toast} };`, w);
  vm.runInContext(spoken(/const val EARS = "((?:[^"\\]|\\.)*)"/.exec(adverts)[1]), w); const l = ['Preso: 2 gemme', 'Preso: 2 gemme', 'Il video non è arrivato alla fine: niente premio.']; for (const s of l) { w.gong.toast(s); assert.equal(text, s, 'the page still says it'); } w.gong.toast(''); assert.deepEqual([...w.__said], l);
});

test('it can only press what says of itself that it closes, or that it consents', () => {
  const all = Object.fromEntries([...adverts.matchAll(/val (\w+) = Regex\("\(\?i\)((?:[^"\\]|\\.)*)"\)/g)].map((m) => [m[1], new RegExp(spoken(m[2]), 'i')])), { CLOSE, LABEL, FORMLESS, CONSENT } = all;
  for (const w of ['Close', 'Chiudi', 'CLOSE VIDEO', 'Close Ad', 'Interstitial close button', 'close_button', 'Skip', 'Salta', 'X', '×']) assert.ok(CLOSE.test(w), w); for (const w of ['Install', 'Installa', 'Learn more', 'Open', 'Apri', 'Resume video', 'Test Ad', 'Closer than ever', 'Enclosed', 'XL', 'Max', 'Report this ad']) assert.ok(!CLOSE.test(w), w);
  for (const w of ['Consent', 'I agree', 'Accetta tutto']) assert.ok(CONSENT.test(w), w); for (const w of ['Do not consent', 'Manage options', 'Non acconsento', 'Consent preferences']) assert.ok(!CONSENT.test(w), w);
  assert.ok(LABEL.test('Test Ad') && LABEL.test('This is a test ad.') && !LABEL.test('Latest address')); assert.ok(FORMLESS.test("Publisher misconfiguration: Failed to read publisher's account configuration; no form(s) configured for the input app ID.") && !FORMLESS.test('The server timed out.'));
  assert.equal([...`${adverts}\n${way}`.matchAll(/input tap/g)].length, 1, 'a finger of the system falls in one place only, on a small button'); assert.match(adverts, /firstOrNull \{ it\.isClickable && small\(it\) \}/);
});

test('that the game has heard of an advert is not enough: it has to be on the screen, or its row says that it was not seen; and no finger falls where the strip lies', () => {
  assert.match(way, /if \(Probe\.NO in out\) unseen\.add\(/, 'wherever it is in the row'); const part = (from) => way.slice(way.indexOf(`private fun ${from}(`)).split(/\n    (?:\/\*\*|private|@Test)/)[0], eyes = part('shown');
  for (const w of ['at.isEmpty() && word.isEmpty() -> "${Probe.NO} ', 'bare -> "${Probe.NO} ', 'kept > 0 -> "${Probe.NO} ']) assert.ok(eyes.includes(w), w); assert.match(eyes, /plain = Look\.plain\(p\); kept = Look\.kept\(p, under\)\n/, 'both are measured on the glass'); assert.match(part('opens'), /\{\s*under = glass\(\); finger\(/, 'what was there before is kept before the finger');
  const rows = Object.fromEntries([...way.matchAll(/\bsee\(g, "(\w)", [\s\S]*?\n        \}\n/g)].map((m) => [m[1], m[0]])); assert.equal(Object.keys(rows).join(''), 'abcdefg'); for (const k of 'bde') { assert.match(rows[k], /val label = shown\(g, /, k); assert.match(rows[k], /; \$label\b/, `${k}: what was seen is in its row`); }
  assert.match(rows.c, /"\$\{Probe\.NO\} tutte e due le volte/, 'what could not be tried is not a green'); assert.match(rows.c, /if \(i == 1\) closes\(g, [^\n]* else \{[^\n]*taken\(g, "reward", n\) \}/, 'an advert that nobody can close before its prize: once as a person, then without its page'); assert.match(part('taken'), /\{\s*g\.end\(\); until\([^\n]*"close \$kind" in heard\(n\)/); assert.match(rows.f, /assertTrue\([^\n]*above\(\)\.isEmpty\)/, 'gone from the screen, and not only for the page'); assert.match(part('tap'), /assertTrue\([^\n]*< ad\.top\)/);
});

const YML = new URL('../../../.github/workflows/oath-android.yml', import.meta.url);
test('the adverts have a free machine for themselves, and the app goes to the owner without waiting for them', { skip: !fs.existsSync(YML) }, () => {
  const jobs = Object.fromEntries(fs.readFileSync(YML, 'utf8').split(/^jobs:\n/m)[1].split(/^(?=  \w+:\n)/m).map((j) => [/^ {2}(\w+):/.exec(j)?.[1], j])); assert.ok(jobs.ads && jobs.private && jobs.pictures);
  assert.match(jobs.ads, /^ {4}runs-on: ubuntu-latest$/m); assert.ok(+/timeout-minutes: (\d+)/.exec(jobs.ads)[1] <= 45); assert.match(jobs.ads, /run: bash ci\/phone\.sh \d+ ads$/m); assert.match(jobs.ads, /^ {4}needs: build$/m); assert.ok(!/secrets\.|: write/.test(jobs.ads)); assert.match(jobs.ads, /grep -nE 'asIfInEurope\|asIfAllowed' "\$map"/);
  assert.match(jobs.private, /^ {4}needs: \[build, phone\]$/m); const seen = Object.keys(jobs).filter((n) => /^ +name: oath-android-api-/m.test(jobs[n])); assert.deepEqual(/^ {4}needs: \[(.+)\]$/m.exec(jobs.pictures)[1].split(', '), seen, 'whoever leaves pictures is waited for'); assert.ok(seen.includes('phone') && seen.includes('ads')); assert.match(jobs.pictures, /if: \$\{\{ !cancelled\(\)/, 'a red job does not keep back its own pictures');
});

test('an account that Block Store gives back late is not lost, and its copy follows the lock of the phone', () => {
  assert.match(code, /keep\.ready\(\{ late = true;/); assert.match(code, /if \(late && !back\.isEnabled\) page\.again\(\)/); assert.match(code, /isEndToEndEncryptionAvailable\.addOnSuccessListener \{ cloud = it == true; if \(cloud\) for \(\(k, v\) in all\(\)\) store\(k, v\) \}/);
});

test('the two apps keep a career of the same length', () => { const swift = fs.readFileSync(new URL('../ios/UltimoGong/SaveStore.swift', import.meta.url), 'utf8'); assert.equal(+code.match(/const val LIMIT = ([\d_]+)L/)[1].replaceAll('_', ''), +swift.match(/([\d_]{6,})/)[1].replaceAll('_', '')); });

test('the wrapper is one of Gradle’s own, and says which Gradle it wants', () => {
  assert.equal(crypto.createHash('sha256').update(raw('gradle/wrapper/gradle-wrapper.jar')).digest('hex'), '7d3a4ac4de1c32b59bc6a4eb8ecb8e612ccd0cf1ae1e99f66902da64df296172'); // the wrapper of 8.14.3, from services.gradle.org/versions/all
  assert.match(read('gradle/wrapper/gradle-wrapper.properties'), /^distributionSha256Sum=[0-9a-f]{64}$/m); assert.match(read('gradle/wrapper/gradle-wrapper.properties'), /^distributionUrl=https\\:\/\/services\.gradle\.org\/distributions\/gradle-[\d.]+-bin\.zip$/m);
});

test('its few words are Italian, all used, and without long dashes', () => {
  const x = read(`${MAIN}res/values/strings.xml`), l = [...x.matchAll(/<string name="(\w+)"[^>]*>([^<]*)</g)]; assert.ok(l.length >= 8); assert.ok(!x.includes('\u2014')); assert.ok(!read('README.md').includes('\u2014'));
  for (const [, k] of l) assert.ok(code.includes(`R.string.${k}`) || manifest.includes(`@string/${k}`), k);
});

// In the storm of touches of android/ci/proof.sh: when the app does not answer, whose fault it is. The lines are of a real run, in which the pretended graphics card had stopped for everybody.
test('whoever looks for the app that another job has built finds it also when only the failed jobs are tried again', () => {
  const steps = fs.readFileSync(new URL('../../../.github/workflows/oath-android.yml', import.meta.url), 'utf8').split(/\n(?= +- )/).filter((s) => s.includes('actions/cache/restore@')); assert.ok(steps.length >= 2);
  for (const s of steps) assert.match(s, /\n +restore-keys: oath-android-\$\{\{ github\.run_id \}\}-(?: #.*)?\n/, s); // the key also holds the number of the attempt, which is another the second time
});

test('it was the phone only if in the same moment programs of the phone stood still too: everything else is of the app', () => {
  const P = 'com.example.ultimogong.proof', OURS = `Window{d03dbc5 u0 ${P}/oath.ring.MainActivity}`, BAR = 'Window{fcb0259 u0 Taskbar}', at = (t, pid, x) => `         ${(1798486000 + t).toFixed(3)}  ${pid}   760 ${x}`;
  const still = (t, who) => at(t, 653, `I WindowManager: ANR in ${who}. Reason:Input dispatching timed out (Waited 5000ms for MotionEvent)`), frame = (end, pid, ms) => at(end, pid, `I HWUI    : Davey! duration=${ms}ms; Flags=0, FrameTimelineVsyncId=291515`), report = (t) => at(t, 653, `E ActivityManager: ANR in ${P} (${P}/oath.ring.MainActivity)`);
  const kept = (t, who = `d03dbc5 ${P}/oath.ring.MainActivity`) => at(t, 653, `W InputDispatcher: Not sending touch to ${who} because it is not responsive`), came = (t, who = `d03dbc5 ${P}/oath.ring.MainActivity`) => at(t, 653, `I InputDispatcher: ${who} spent 15480ms processing MotionEvent(deviceId=15, action=DOWN)`), closed = (t, pid, why) => at(t, 653, `I ActivityManager: Killing ${pid}:${P}/u0a152 (adj 0): ${why}`);
  const whose = (lines, v = {}) => execFileSync('awk', [...Object.entries({ pack: P, pid: 3445, from: 0, now: 0, ...v }).flatMap(([k, x]) => ['-v', `${k}=${x}`]), '-f', fileURLToPath(new URL('ci/whose.awk', APP))], { input: `--------- beginning of main\n${[...lines].sort().join('\n')}\n`, encoding: 'utf8' }).trim().split('\t'); // in the order of the clock, as the phone writes them
  const stop = still(531.233, OURS), end = frame(541.704, 3445, 16349), ours = [stop, kept(531.242), end, came(541.706), report(544.763)], theirs = [frame(541.588, 1571, 7993), still(538.934, BAR)], is = (who, lines, v) => assert.equal(whose(lines, v)[0], who, lines.join('\n'));
  assert.deepEqual(whose([...ours, ...theirs]).slice(0, 3), ['phone', '1', '16.3']); is('none', []); is('none', theirs); is('app', ours); is('none', [...ours, ...theirs], { from: 8 }); // before the storm: judged by whoever was there
  is('phone', [...ours, theirs[0]]); is('app', [...ours, frame(541.588, 1571, 3999)]); is('phone', [...ours, frame(544.6, 1571, 4000)]); is('app', [...ours, frame(544.8, 1571, 7993)]); is('phone', [...ours, frame(538.8, 1044, 4000)]); is('app', [...ours, frame(538.6, 1044, 9000)]);
  is('phone', [...ours, theirs[1]]); is('phone', [...ours, still(546.2, BAR)]); is('app', [...ours, still(546.3, BAR)]); is('phone', [...ours, still(516.3, BAR)]); is('app', [...ours, still(516.2, BAR)]);
  const without = (...l) => ours.filter((x) => !l.includes(x)); is('app', [...without(end), theirs[0]]); assert.deepEqual(whose([...without(end), theirs[1]]).slice(0, 3), ['phone', '1', '15.5']); // nothing that ours was drawing: nobody knows with whom it came back, but for how long the touches had waited, yes
  is('app', [...ours, ...theirs, still(600, OURS), came(604), report(606)]); assert.equal(whose([...ours, ...theirs, still(600, OURS), came(604), report(606), still(601, BAR)])[1], '2'); // each time needs a reason of its own
  is('app', [...ours, at(540, 653, `I ActivityManager: Start proc 3999:${P}/u0a152 for next-top-activity {${P}/oath.ring.MainActivity}`), frame(541.6, 3999, 6148)]); is('app', [...ours, still(532, 'input window owned by pid=3445')], { now: 1 }); is('phone', [...ours, still(532, 'input window owned by pid=1571')]); is('app', [...ours, still(532, 'Window{abc0259 u0 PopupWindow:12ab}')]); // ours too, under other names
  is('late', [...without(ours.at(-1)), ...theirs]); is('phone', [...without(ours.at(-1)), ...theirs], { now: 1 }); is('app', without(ours.at(-1)), { now: 1 }); // the system is still writing
  // With the others and never back: Android does not say it twice, and the second storm would fall on a window that is still stuck. Of whoever has been closed for this, nothing is known: it begins again from nothing.
  const never = [stop, kept(531.242), report(544.763), ...theirs]; is('app', never); assert.match(whose(never)[3], /never answered again/); is('app', [...never, came(541.6, 'fcb0259 Taskbar')]); is('phone', [...never, came(546)]); is('app', [...ours, ...theirs, kept(550)]);
  is('app', [kept(931), kept(932), still(938, BAR)]); is('none', [kept(931, 'fcb0259 Taskbar'), still(938, BAR)]); is('none', [kept(520)], { from: 2 });
  assert.deepEqual(whose([...never, closed(545, 3445, 'user request after error')]).slice(0, 3), ['phone', '1', '18.8']); is('app', [...never, closed(545, 3445, 'stop com.example')]); is('app', [...never, closed(545, 1571, 'bg anr')]);
  const proof = read('ci/proof.sh'); assert.match(proof, /-f ci\/whose\.awk/); assert.match(proof, /non giudicata: /); assert.match(proof, /\$\{LIMIT:-\d+\}/); assert.match(read('ci/phone.sh'), /LIMIT=\$left timeout \$left bash ci\/proof\.sh/);
  for (const f of tree('ci/').filter((x) => x.endsWith('.sh'))) execFileSync('bash', ['-n', fileURLToPath(new URL(f, APP))]);
});

test('what plays by itself on the phones of Firebase Test Lab is only in the copy to try, and nothing of it goes to a shop', () => {
  const D = 'app/src/debug/', debug = read(`${D}AndroidManifest.xml`), loop = tree(D).filter((f) => f.endsWith('.kt')).map(read).join('\n'), CALL = 'com.google.intent.action.TEST_LOOP';
  assert.match(debug, /<application android:name="oath\.ring\.LoopApp">/); assert.ok(debug.includes(`<action android:name="${CALL}" />`) && debug.includes('<category android:name="android.intent.category.DEFAULT" />') && debug.includes('<data android:mimeType="application/javascript" />')); assert.ok(loop.includes(`const val ACTION = "${CALL}"`));
  const others = fs.readdirSync(new URL('app/src/', APP)).filter((d) => d !== 'debug' && d !== 'testDebug'); assert.ok(others.includes('main')); for (const f of others.flatMap((d) => tree(`app/src/${d}/`))) assert.ok(!/TEST_LOOP|LoopApp|loop\.js/.test(f + read(f)), f);
  assert.ok(!/src\/debug|"debug"\)\s*\.\s*(java|kotlin|assets|manifest)|TEST_LOOP|LoopApp/.test(read('app/build.gradle.kts')), 'nobody lends that folder to another build'); assert.match(fs.readFileSync(new URL('../../../.github/workflows/oath-android.yml', APP), 'utf8'), /bash ci\/loop\.sh packages/, 'the build looks into the packages too'); assert.match(read('ci/loop.sh'), /unzip -p "\$f" '\*\.dex' .*grep -qa oathLoop /, 'and into their code'); assert.match(loop, /js\("window\.oathLoop/, 'where that word is, in the copy to try');
  const main = read(`${MAIN}kotlin/oath/ring/MainActivity.kt`), start = main.slice(main.indexOf('override fun onCreate(')); assert.match(start, /^override fun onCreate\(savedInstanceState: Bundle\?\) \{\s*super\.onCreate\(savedInstanceState\)/, 'the career of who plays is put aside inside super.onCreate(): nothing may be read before'); assert.ok(start.indexOf('saves.load()') > 0);
  assert.match(loop, /for \(k in listOf\("app\.save", "app\.keep"\)\) screen\.router\.on\(k\) \{ _, r -> r\.ok\(\) \}/, 'what a test saves is written nowhere: late, it would lie over the career that has just come back'); assert.match(loop, /if \(ours\) activity\.finish\(\) else used = true; return/, 'and nobody plays in the process of a test: he would read its career, and save it over his own'); assert.match(read('ci/loop.sh'), /start 99 > \/dev\/null;.*its=\$\(app\); for k in .*; do ordinary; done\n/, 'on the pretended phone the icon is touched while a test closes');
  const scenes = [...loop.matchAll(/^    (ONE|HEAVY|LONG)\("([^"]+)"/gm)].map((m) => m[2]); assert.deepEqual(scenes, ['Un incontro', 'La sala più pesante', 'Dieci minuti di fila']); assert.equal(+debug.match(/android:name="com\.google\.test\.loops" android:value="(\d+)"/)[1], scenes.length);
  const guide = fs.readFileSync(new URL('../docs/TELEFONI-VERI.md', import.meta.url), 'utf8'); for (const n of scenes) assert.ok(guide.includes(`«${n}»`), n); assert.ok(!(loop + guide).includes('\u2014'));
});

test('no class of the tests has the name of one of the app: there it would take its place', () => {
  // They are all in the package oath.ring, and the phone looks into the app of the tests first, as the unit tests do with their own. It has happened: an «Ask» of the test where the app has the one that reads what the page says, and the app went down at the first word. No compiler says it. A file with something outside of its classes is a class too, FileKt.
  const names = (d) => tree(`app/src/${d}/`).filter((f) => f.endsWith('.kt')).flatMap((f) => { const t = read(f), l = [...t.matchAll(/^(?:(?:public|internal|private|data|enum|sealed|abstract|open|value|annotation|fun) )*(?:class|object|interface|typealias) (\w+)/gm)].map((m) => m[1]); return /^(?:(?:public|internal|private|const|inline|suspend|lateinit) )*(?:fun|val|var) (?!interface)/m.test(t) ? [...l, `${f.split('/').at(-1).slice(0, -3)}Kt`] : l; });
  const sets = fs.readdirSync(new URL('app/src/', APP)), app = new Set(sets.filter((d) => !/test/i.test(d)).flatMap(names)), tests = sets.filter((d) => /test/i.test(d)); assert.ok(['Ask', 'LoopApp', 'MainActivity', 'SaveStoreKt'].every((n) => app.has(n)) && tests.length === 3, 'they are still read from the code');
  for (const d of tests) { const own = names(d); assert.ok(own.length, d); assert.deepEqual(own.filter((n) => app.has(n)), [], d); }
});
