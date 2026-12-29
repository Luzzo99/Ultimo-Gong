// The app for Android, for what can be looked at without its tools: whether it keeps to docs/PONTE.md, what it asks of the phone, whose ids are in it. Its own tests are in android/. Run: node --test tests/android.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { deflateRawSync } from 'node:zlib';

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
  assert.match(code, /if \(!isTaskRoot && intent\.action == Intent\.ACTION_MAIN && intent\.hasCategory\(Intent\.CATEGORY_LAUNCHER\)\) return finish\(\)/); assert.match(code, /router\.on\("app\.save"\)[^\n]*\n[^\n]*!SaveStore\.goesOn\(career, t\)[^\n]*\n[^\n]*val ok = saves\.store\(t\); soon \{ if \(ok\) r\.ok\(\) else r\.no\(Code\.INTERNAL/, 'and what the phone has not written is said');
});

test('a page that has gone in front of somebody is told to the next one, and only to that one', () => {
  assert.match(code, /Log\.w\(TAG, "the page has gone, crash: \$\{detail\.didCrash\(\)\}"\); if \(view === this@Page\.view\) \{ close\(\); activity\.fallen\(detail\.didCrash\(\)\) \}/); assert.match(code, /fun fallen\(crash: Boolean\) \{\s*val now = SystemClock\.elapsedRealtime\(\); Falls\.word\(crash, front\?\.let \{ now - it \}\)\?\.let \{ fell = it \}\s*leaving\(\); if \(!falls\.again\(now\)\) notice\.fallen\(\) else if \(awake && !page\.open\(\)\)/, 'the word first: the page is opened with it');
  assert.match(code, /override fun onResume\(\) \{\s*super\.onResume\(\); front = SystemClock\.elapsedRealtime\(\);/); assert.match(code, /override fun onPause\(\) \{ asleep = true; front = null;/); assert.match(code, /heat\.now\(\), fell\)/); assert.match(code.match(/router\.on\("app\.hello"\)[\s\S]*?\n        \}/)[0], /if \(fell != null\) \{ fell = null; page\.renew\(\) \}/, 'and a page that starts again by itself does not find it'); assert.equal(code.match(/\bfell = (?!null)/g).length, 1);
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

// The whole way (GameTest.theWholeWay). Its phone can die too, and then it may be for a drawing of ours: so nobody is let off. The rows are those of a run that went well.
const WHOLE = ['memoria sul titolo', "memoria dopo dieci secondi d'incontro", 'calore e risparmio energetico', 'telefono piccolo', 'tablet', '«dimensione dello schermo» cambiata a gioco aperto', '«dimensione dello schermo» cambiata dalle impostazioni, e ritorno', 'tacca, nel menu', "tacca, nell'incontro", "tacca, nell'incontro, girato", 'memoria alla fine'];

test('what a phone has closed to find room is told apart from what the test closes, and going round in circles from coming back once', () => {
  const room = /^room\(\) \{\n[\s\S]*?\n\}$/m.exec(read('ci/emulator.sh'))[0], line = (tag, x) => `12-29 03:01:02.345 ${tag}( 2609): ${x}`, gone = (fell = false) => line('W/Oath    ', `the page has gone, crash: ${fell}`), hello = line('I/Oath    ', 'hello, version 1.0.0 (1)'), ours = [line('I/Oath    ', 'the test takes the page away'), gone()];
  assert.ok(way.includes('Log.i(TAG, "the test takes the page away"); held = null; on { WebViewCompat.getWebViewRenderProcess('), 'it says so just before, and waits for another one'); assert.ok(code.includes('"the page has gone, crash: ') && code.includes('"hello, version '));
  const kill = (who) => line('I/lowmemorykiller', `Kill '${who}' (3101), uid 99000, oom_score_adj 0 to free 312000kB rss, 0kB swap; reason: low watermark is breached`), page = [kill('com.android.webview:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0'), gone()];
  const said = (own, log = own, has = '1959') => { const out = fs.mkdtempSync(path.join(tmpdir(), 'oath-')); try { fs.writeFileSync(path.join(out, 'own.txt'), own.filter((l) => l.includes('/Oath')).map((l) => `${l}\n`).join('')); if (log) fs.writeFileSync(path.join(out, 'logcat.txt'), [...log, 'I/x: end'].join('\n')); return execFileSync('bash', ['-c', `${room}\nroom`], { encoding: 'utf8', env: { ...process.env, out, has, pack: 'it.prova' } }).trim().split('\n').map((l) => l.split(' | ')[1]); } finally { fs.rmSync(out, { recursive: true, force: true }); } };
  assert.deepEqual(said([hello, ...ours, hello]), ['1959 MB; programmi chiusi per fare posto: 0', 'mai']); assert.deepEqual(said([hello], null, ''), ['? MB; programmi chiusi per fare posto: ?', 'mai'], 'without the log of the phone nothing is known');
  assert.deepEqual(said([...page, hello, ...ours, hello]), ['1959 MB; programmi chiusi per fare posto: 1', '1 volta, per fare posto, prima ancora del suo saluto; poi è tornata da sola']); assert.equal(said([hello, gone(true)])[1], '1 volta, per un guasto suo; la prova è finita prima che tornasse');
  assert.deepEqual(said([hello, ...page, ...page, ...page, kill('it.prova'), line('E/ActivityManager', 'ANR in com.android.systemui'), line('E/ActivityManager', 'ANR in it.prova.test (it.prova.test/x)'), line('E/ActivityManager', 'ANR in com.android.systemui')]), ['1959 MB; programmi chiusi per fare posto: 4, e uno è il gioco; senza risposta: com.android.systemui', '3 volte, per fare posto, 2 prima ancora del suo saluto: gira in tondo; la prova è finita prima che tornasse']);
});

test('nobody goes into a page to weigh it, and one that falls by itself is told at once, with what the phone has written about it', () => {
  // Without --local the process has to answer too, and that alone has brought down the page of Android 14: a minute later the test had said «expected:<1> but was:<null>» (run 52484551991, from which the lines are).
  const asks = [...tree('ci/'), ...tree('app/src/androidTest/')].flatMap((f) => read(f).match(/dumpsys meminfo .{12}/g) ?? []); assert.deepEqual(asks.map((a) => a.slice(0, 24)), Array(2).fill('dumpsys meminfo --local '));
  const still = /^ {4}private fun still\(\) \{\n[\s\S]*?\n {4}\}$/m.exec(way)[0], [fell, taken] = [...still.matchAll(/"(\^[^"\n]+)"/g)].map((m) => new RegExp(m[1])), kept = (rule, l) => l.map((x) => x.trim()).filter((x) => rule.test(x));
  const fall = ['Cmdline: com.android.webview:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0', 'pid: 2636, tid: 2658, name: binder:2636_3  >>> com.android.webview:sandboxed_process0:org.chromium.content.app.SandboxedProcessService0:0 <<<', 'uid: 99000', 'signal 0 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr --------', 'Cause: null pointer dereference', '    rax 0000000000000000  rbx 0000000000000009', '1 total frames', 'backtrace:', '      #00 pc 00000000048cac88  /product/app/webview/webview.apk!libwebviewchromium.so (offset 0x6f1b000)', 'the page has gone, crash: true'];
  assert.deepEqual(kept(fell, fall), [1, 3, 4, 8].map((k) => fall[k].trim())); assert.deepEqual(kept(taken, [...fall, "Kill 'com.android.webview:sandboxed_process0:x' (2636), uid 99000, oom_score_adj 0", "Kill 'com.android.camera2' (2112), uid 10040"]).length, 1);
  const body = (name) => new RegExp(`^ {4}private fun ${name}\\([\\s\\S]*?\\n(?= {4}(?:private|/\\*\\*|//))`, 'm').exec(way)[0]; for (const f of ['js', 'until', 'memory']) assert.match(body(f), /\bstill\(\)/, f); assert.match(body('until'), /doing = what/); assert.match(body('hello'), /held = view\(\); up = true/); assert.ok(!/held = |still\(\)/.test(way.slice(way.indexOf('// ---- the test adverts of Google'))), 'the adverts look after theirs by themselves');
});

test('a phone that dies under the game is known at once, and is red whatever the next one says; a fall of the app is never put down to the phone', async () => {
  assert.match(way, /numbers\.delete\(\); watch\(\); hello\(/); for (const n of WHOLE) if (!n.startsWith('calore')) assert.ok(way.includes(`"${n.replace(/^(memoria|tacca,|«dimensione dello schermo» cambiata) /, '')}"`), n); for (const n of ['"memoria $at"', '"tacca, $how"', '"«dimensione dello schermo» cambiata ${', '"calore${if (low) " e risparmio energetico"']) assert.ok(way.includes(n), n);
  // The scripts as they are, but for the clocks: 3 s for 180 and for 60, 9 for 360. Each runs in a folder of its own, all together, against the tools of tests/pretend.sh. After each, what the job says of it («tell»), as it is written in the workflow.
  const flow = new URL('../../../.github/workflows/oath-android.yml', import.meta.url), tell = fs.existsSync(flow) && fs.readFileSync(flow, 'utf8').split('\n  phone:\n')[1].split('- name: Say how it went\n')[1].match(/^ {8}run: \|\n((?: {10}.*\n)+)/m)[1].replace(/^ {10}/gm, '');
  const top = fs.mkdtempSync(path.join(tmpdir(), 'oath-')), here = fileURLToPath(new URL('pretend.sh', import.meta.url)), quick = (s, ...l) => l.reduce((t, [a, b]) => { assert.ok(t.includes(a), a); return t.replaceAll(a, b); }, s), log = (s, tag = 'I/Oath    ', pid = 2609) => `12-29 03:01:02.345 ${tag}( ${pid}): ${s}\n`;
  const play = (name, FATES, { api = 36, MEMORY = '', late = 1400, storm = '', first = '', last = '', end = '', rows = WHOLE, cut = false, swap = [] } = {}) => new Promise((done) => {
    const d = path.join(top, name), put = (f, s = '') => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s, { mode: 0o755 }); }, there = (f) => fs.existsSync(path.join(d, f)) ? fs.readFileSync(path.join(d, f), 'utf8').trim().split('\n') : null, link = (f) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.symlinkSync(here, path.join(d, f)); };
    for (const f of ['debug/app-debug.apk', 'androidTest/debug/app-debug-androidTest.apk']) put(`app/build/outputs/apk/${f}`); for (const f of ['bin/sleep', 'bin/sudo', 'bin/ps', 'bin/top', 'bin/gdb', 'sdk/build-tools/1/aapt2', 'sdk/platform-tools/adb', 'sdk/emulator/emulator', 'sdk/cmdline-tools/latest/bin/sdkmanager', 'sdk/cmdline-tools/latest/bin/avdmanager']) link(f);
    put('ci/give.sh', read('ci/give.sh')); put('ci/card.sh', read('ci/card.sh')); put('ci/emulator.sh', quick(read('ci/emulator.sh'), ['still=180;', 'still=3;'], ['draws 60', 'draws 3'], ['quiet=360; }\n#', 'quiet=9; }\n#'])); put('ci/phone.sh', quick(read('ci/phone.sh'), ['draws 180', 'draws 3'], ['late=1400;', `late=${late};`], ...(cut ? [['$((2400 - SECONDS)); whole=', '$((SPENT ? 4 : 2400 - SECONDS)); whole=']] : []), ...swap)); if (end !== null) put('end.txt', end);
    put('ci/proof.sh', `echo "versione accorciata | aperta, $LIMIT s" >> out/numbers.txt; ${storm}\n`); put('phone/files/pictures/01-titolo.png', 'titolo'); put('said.txt', [log('started: theWholeWay(oath.ring.GameTest)', 'I/TestRunner'), first, log('hello, version 1.0.0 (1)'), log('01-titolo: hello after 249 s'), ...rows.map((n) => log(`${n}: cento`)), last].join(''));
    const c = spawn('bash', ['ci/phone.sh', api, 'game'], { cwd: d, env: { ...process.env, SIM: d, HOME: path.join(d, 'home'), ANDROID_HOME: path.join(d, 'sdk'), PATH: `${path.join(d, 'bin')}:${process.env.PATH}`, SPENT: '', MEMORY, FATES } }); let said = ''; for (const o of [c.stdout, c.stderr]) o.on('data', (x) => { said += x; });
    c.on('close', (code) => { try { process.kill(+there('pid')[0]); } catch {} const before = fs.readdirSync(path.join(d, 'log')).filter((f) => f.startsWith('stopped-')); assert.ok(before.length < 2); const told = tell && spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', tell.replaceAll('${{ matrix.api }}', api)], { cwd: d, env: { ...process.env, GITHUB_STEP_SUMMARY: path.join(d, 'summary.md') }, encoding: 'utf8' }); done({ told, summary: there('summary.md')?.join('\n'), code, said, there, phones: there('instrument')?.length ?? 0, shrunk: !!there('out/numbers.txt')?.some((l) => l.startsWith('versione accorciata | aperta')), errors: said.split('\n').filter((l) => l.startsWith('::error')), row: (k, f = 'out') => there(`${f}/numbers.txt`)?.find((l) => l.startsWith(`${k} | `))?.slice(k.length + 3), before: before[0] && `log/${before[0]}/out` }); });
  });
  const BLAME = 'la scheda grafica finta si è fermata: può essere un nostro disegno, guarda i registri', fell = log('Process: it.prova, PID: 2609', 'E/AndroidRuntime') + log('java.lang.IllegalStateException: ours', 'E/AndroidRuntime'), system = log('Process: it.prova, PID: 2609', 'E/AndroidRuntime') + log('DeadSystemException: The system died', 'E/AndroidRuntime');
  try {
    const all = await Promise.all([play('well', 'ok'), play('small', 'ok', { api: 34, MEMORY: '2048' }), play('blind', 'blind'), play('bad', 'bad'), play('stop', 'stop ok'), play('twice', 'stop stop'), play('late', 'stop ok', { late: 0 }), play('slow', 'stop mute', { cut: true }), play('gone', 'gone ok', { rows: Array.from({ length: 20 }, (_, k) => `${k + 10}-fotografia`) }), play('fall', 'fall ok', { first: system }), play('mute', 'mute ok'), play('crash', 'crash ok', { first: fell }), play('both', 'both ok', { first: fell }), play('page', 'stop ok', { first: log('the page has gone, crash: true', 'W/Oath    ') }), play('away', 'gone ok', { first: fell }), play('last', 'last ok'), play('storm', 'ok ok', { storm: ': > "$SIM/stop"; exit 1' }), play('shut', 'ok ok', { storm: ': > "$SIM/dead"; kill "$(cat "$SIM/pid")"; exit 1' })]), [well, small, blind, bad, stop, twice, late, slow, gone, fall, mute, crash, both, page, away, last, storm, shut] = all;
    // The ends that deceive: whoever falls writes it in a log of its own, or nobody writes it, or only in the last instant, or the line of who is listening has broken before; and when a phone dies many fall together with it.
    const native = (pid, name) => log(`Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x28 in tid 2788 (Chrome_InProcGp), pid ${pid} (${name})`, 'F/libc    ', pid), waited = (x) => log('Process: it.prova, PID: 2609', 'E/AndroidRuntime') + log(`java.util.concurrent.TimeoutException: ReferenceQueueDaemon timed out while targeting ${x}@44dfba5`, 'E/AndroidRuntime'), others = Array.from({ length: 12 }, (_, k) => log(`java.util.concurrent.TimeoutException: of somebody else ${'x'.repeat(900)}`, 'E/AndroidRuntime', 1583 + k)).join('');
    const more = await Promise.all([play('own', 'stop ok', { first: native(2609, 'it.prova') }), play('alien', 'stop ok', { first: native(1700, 'd.process.acore') }), play('drawn', 'stop ok', { first: waited('android.graphics.HardwareRenderer$DestroyContextRunnable') }), play('kept', 'stop ok', { first: waited('oath.ring.Page$1') }), play('dumb', 'both ok'), play('closing', 'end ok', { end: native(2609, 'it.prova') }), play('torn', 'gone ok', { first: fell, end: null }), play('sunk', 'sunk ok'), play('asleep', 'stop asleep asleep asleep', { swap: [[' 360"', ' 2"'], [' 480"', ' 2"']] }), play('crowd', 'crash', { last: fell + others }), play('endless', 'mute', { swap: [['within 2580 bash ci/emulator.sh', 'within $((SECONDS + 4)) bash ci/emulator.sh']] })]), [own, alien, drawn, kept, dumb, closing, torn, sunk, asleep, crowd, endless] = more; all.push(...more);
    const is = (r, code, phones, shrunk) => assert.deepEqual([r.code, r.phones, r.shrunk], [code, phones, shrunk], r.said), config = (r) => r.there('home/.android/avd/oath.avd/config.ini').filter((l) => l.startsWith('hw.ramSize=')).at(-1);
    is(well, 0, 1, true); assert.deepEqual(well.errors, []); assert.equal(config(well), 'hw.ramSize=4096'); is(small, 0, 1, false); assert.equal(config(small), 'hw.ramSize=2048'); assert.equal(small.row('memoria di questo telefono finto'), '1960 MB; programmi chiusi per fare posto: 0');
    // A phone that has never given a picture is judged by what the test says, and not by them.
    is(blind, 0, 1, true); assert.deepEqual(blind.errors, []); assert.match(blind.said, /^::warning::Before the test the pretended phone gave no picture of its screen/m); assert.ok(!well.said.includes('gave no picture'));
    // Its card has stopped: the words that whoever reads has to find, what had been seen, what the card was doing, and red although on the second phone all is well.
    is(stop, 1, 2, true); assert.equal(stop.errors.length, 2); for (const e of stop.errors) assert.ok(e.includes(`::${BLAME}. `), e); assert.match(stop.errors[1], /è arrivata in fondo$/); assert.match(stop.row('prima di questo telefono'), /^un altro non è arrivato in fondo: la scheda grafica finta si è fermata\. .* resta rossa/);
    const doing = 'lo stesso filo della scheda era al lavoro tutte e due le volte che si è guardato (al 99% di un processore), in codice fatto sul momento, come è quello di uno shader'; assert.deepEqual(stop.there(`${stop.before}/numbers.txt`), [...WHOLE.map((n) => `${n} | cento`), 'la prova | NON VISTO il resto: la scheda grafica finta si è fermata', 'memoria di questo telefono finto | 3920 MB; programmi chiusi per fare posto: 0', 'la pagina del gioco tolta dal telefono | mai', `la scheda grafica finta, in quel momento | ${doing}`]);
    for (const r of [stop, gone]) assert.deepEqual(r.there(`${r.before}/pictures/01-titolo.png`), ['titolo'], 'brought here before it was too late, even with no row for the table yet'); assert.ok(stop.there(`${stop.before}/card/host-stacks-2.txt`).length > 3); assert.ok(stop.said.includes(`What there was is in ${stop.before.slice(0, -4)}\n`));
    is(twice, 1, 2, false); assert.match(twice.errors.at(-1), /: è morto il telefono, dell'app non si sa niente \(era già il secondo\)$/); is(late, 1, 1, false); assert.match(late.errors.at(-1), /: è morto il telefono, dell'app non si sa niente \(non c'era più il tempo /); assert.ok(late.errors[0].includes(BLAME));
    is(slow, 1, 2, true); assert.match(slow.row('la prova'), /^fermata dopo [1-4] s, non ha fatto in tempo ad arrivare in fondo$/); assert.match(slow.errors.at(-1), /la stessa prova non ha fatto in tempo a finire$/);
    for (const [r, w] of [[gone, 'il telefono finto si è chiuso da solo'], [fall, 'è caduto il sistema del telefono finto, o la linea con lui']]) { is(r, 1, 2, true); assert.equal(r.row('la prova', r.before), `NON VISTO il resto: ${w}`); for (const e of r.errors) assert.ok(e.includes(`::${w}: può essere un nostro disegno`), e); }
    // The same thread in both looks, and where it stands: a shader has no name, a library has one.
    const card = 'la scheda grafica finta, in quel momento'; assert.equal(twice.row(card), doing.replace(/in codice .*/, 'in libGLESv2.so')); assert.equal(fall.row(card, fall.before), 'nessun filo della scheda era al lavoro: aspettavano tutti'); assert.equal(gone.row(card, gone.before), "l'emulatore non c'era più");
    for (const r of all) for (const l of `${r.said}\n${r.told?.stdout}`.split('\n').filter((x) => x.startsWith('::'))) assert.ok(!/%(?!25|0A|2C)/.test(l), l); // GitHub reads a bare % as the beginning of something else
    // In the notes and on the page of the run there is a table for the phone before this one too, if there was one.
    if (tell) for (const r of all) { assert.equal(r.told.status, 0, r.told.stderr); assert.equal(r.told.stdout.includes('what the phone before this one had seen::'), !!r.before); assert.equal(r.summary.match(/^\| Che cosa \| Quanto \|$/gm).length, !!r.before + !!r.there('out/numbers.txt')); for (const l of r.told.stdout.split('\n')) assert.ok(Buffer.byteLength(l) < 4300, l); } if (tell) assert.ok(stop.summary.includes(`| la scheda grafica finta, in quel momento | ${doing} |`) && !stop.summary.split('Prima di questo ')[0].includes(doing));
    // Of the app: as red as before, on the first phone, and nobody says that it was the card.
    for (const [r, shrunk, w] of [[bad, true], [crash, true], [mute, false, 'the phone still gave pictures'], [both, false, 'before that it had crashed'], [page, false, 'before that its page had fallen by itself'], [away, false, 'before that it had crashed'], [last, false], [own, false, 'before that it had crashed'], [kept, false, 'before that it had crashed'], [dumb, false, 'before that it had closed, and nobody has written why'], [closing, false, 'before that it had crashed'], [torn, false, 'before that it had crashed'], [crowd, true], [endless, true, 'it was stopped, so that something could still be said of it']]) { is(r, 1, 1, shrunk); assert.ok(!/può essere un nostro disegno|nothing of the app/.test(r.said), r.said); assert.equal(r.before, undefined); if (w) assert.ok(r.errors.some((e) => e.includes(w)), r.said); }
    assert.match(mute.row('la prova'), /ancora immagini dello schermo: aspetta per sempre qualcosa dell'app, o della prova$/); assert.ok(last.there('out/instrument.txt').join().includes('Process crashed')); assert.ok(last.there('out/own.txt').length > 5, 'what was heard, when nobody can be asked any more'); for (const r of [mute, both, away, last]) assert.equal(r.row('versione accorciata'), 'non aperta, la prova prima di lei è rimasta a metà');
    // Of somebody else, or somebody who had waited in vain for the graphics card: that is of the phone. And of a phone that never wakes it is said that nothing is known.
    for (const r of [alien, drawn, sunk]) { is(r, 1, 2, true); for (const e of r.errors) assert.ok(e.includes(`::${BLAME}. `), e); } is(asleep, 1, 1, false); assert.ok(asleep.errors[0].includes(BLAME)); assert.match(asleep.errors.at(-1), /: è morto il telefono, dell'app non si sa niente \(un altro non si è acceso: after \d+ s it was not awake; /);
    // What the app wrote before it fell is what whoever reads needs: not hidden by the falls of the others, and also when only who was listening has heard it.
    assert.equal(crowd.there('out/own.txt').filter((l) => /somebody else/.test(l)).length, 0); assert.match(closing.there('out/own.txt').at(-1), /Fatal signal 11/); if (tell) { assert.match(crowd.told.stdout, /what the app wrote::.*IllegalStateException: ours/); assert.match(sunk.told.stdout, /^::error::API 36, the phone before this one: 1\) theWholeWay\(oath\.ring\.GameTest\)$/m); }
    for (const [r, w] of [[storm, BLAME], [shut, BLAME.replace(/^[^:]*/, 'il telefono finto si è chiuso da solo')]]) { is(r, 1, 1, true); assert.equal(r.errors.length, 1); assert.ok(r.errors[0].includes(`::${w}. Era il turno della versione accorciata. `), r.said); }
  } finally { fs.rmSync(top, { recursive: true, force: true }); }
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
  let text = '', hear = () => {}; const t = { get textContent() { return text; }, set textContent(v) { if (v !== text) { text = v; hear(); } }, classList: { add() {}, remove() {}, contains: () => true } }, toast = /^ {2}(toast\(text[^)]*\) \{.*\})$/m.exec(fs.readFileSync(new URL('../web/src/main.js', import.meta.url), 'utf8'))[1];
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

test('a phone with little memory plays the whole way in a place of its own, and the app goes to the owner whatever it says', { skip: !fs.existsSync(YML) }, () => {
  const jobs = Object.fromEntries(fs.readFileSync(YML, 'utf8').split(/^jobs:\n/m)[1].split(/^(?=  \w+:\n)/m).map((j) => [/^ {2}(\w+):/.exec(j)?.[1], j])), rows = [...jobs.phone.matchAll(/^ {10}- \{ api: (\d+), expect: (\w+)(?:, memory: (\d+))? \}$/gm)].map((m) => ({ api: m[1], expect: m[2], memory: +(m[3] ?? 0) })), small = rows.filter((r) => r.memory), others = rows.filter((r) => !r.memory).map((r) => r.api);
  assert.deepEqual(small.map((r) => [r.api, r.expect]), [['34', 'game']]); assert.ok(small[0].memory >= 1536 && small[0].memory <= 3072, 'the emulator takes no less, and 4 GB are already on the other one'); assert.ok(others.length >= 2 && new Set(rows.map((r) => r.api)).size === rows.length, 'each leaves its pictures under the name of its own system'); assert.match(jobs.phone, /^ {6}fail-fast: false$/m);
  assert.match(jobs.phone, /- name: Play it\n +id: play\n +env:\n +MEMORY: \$\{\{ matrix\.memory \}\}\n +run: \|\n +bash ci\/phone\.sh \$\{\{ matrix\.api \}\} \$\{\{ matrix\.expect \}\}\n +echo "api\$\{\{ matrix\.api \}\}=well" >> "\$GITHUB_OUTPUT"\n/, 'it says «well» only after a phone that went well');
  // Each of the others has a word of its own, and the owner's copy asks for exactly those.
  const words = [...jobs.phone.split(/^ {4}outputs:\n/m)[1].split(/^ {4}\w/m)[0].matchAll(/^ {6}api(\d+): \$\{\{ steps\.play\.outputs\.api\1 \}\}$/gm)].map((m) => m[1]); assert.deepEqual(words, others); const when = /^ {4}if: (.+)$/m.exec(jobs.private)[1]; assert.match(when, /!cancelled\(\) && needs\.build\.result == 'success'/); assert.deepEqual([...when.matchAll(/needs\.phone\.outputs\.api(\d+) == 'well'/g)].map((m) => m[1]), others); assert.ok(!when.includes('needs.phone.result'));
  for (const j of [jobs.phone, jobs.ads]) assert.match(j, /for f in log\/stopped-\*\/out\/numbers\.txt; do/, 'and a phone that has died before this one is told of');
  // GitHub does not say why it stops a job, so nothing on the phone may last until then. The update has fewer minutes, and looks after its own.
  const sh = read('ci/phone.sh'), last = Math.max(...[...sh.matchAll(/within (\d+) |\$\(\((\d+) - SECONDS\)\)/g)].map((m) => +(m[1] ?? m[2]))); assert.deepEqual([...sh.matchAll(/within \d+ \w+ ci\/(\w+)/g)].map((m) => m[1]), ['loop', 'update', 'emulator'], 'each of the tests has an end');
  for (const k of ['phone', 'ads', 'loop']) assert.ok(last <= (+/timeout-minutes: (\d+)/.exec(jobs[k])[1] - 2) * 60, `${k}: ${last} s are too many`);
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

// android/ci/whose.awk: whose fault it was, by the lines that logcat -v epoch has written.
const P = 'com.example.ultimogong.proof';
const whose = (lines, v = {}) => execFileSync('awk', [...Object.entries({ pack: P, pid: 3445, from: 0, now: 0, ...v }).flatMap(([k, x]) => ['-v', `${k}=${x}`]), '-f', fileURLToPath(new URL('ci/whose.awk', APP))], { input: `--------- beginning of main\n${[...lines].sort().join('\n')}\n`, encoding: 'utf8' }).trim().split('\t'); // in the order of the clock, as the phone writes them

test('it was the phone only if in the same moment programs of the phone stood still too: everything else is of the app', () => {
  const OURS = `Window{d03dbc5 u0 ${P}/oath.ring.MainActivity}`, BAR = 'Window{fcb0259 u0 Taskbar}', at = (t, pid, x) => `         ${(1798486000 + t).toFixed(3)}  ${pid}   760 ${x}`;
  const still = (t, who) => at(t, 653, `I WindowManager: ANR in ${who}. Reason:Input dispatching timed out (Waited 5000ms for MotionEvent)`), frame = (end, pid, ms) => at(end, pid, `I HWUI    : Davey! duration=${ms}ms; Flags=0, FrameTimelineVsyncId=291515`), report = (t) => at(t, 653, `E ActivityManager: ANR in ${P} (${P}/oath.ring.MainActivity)`);
  const kept = (t, who = `d03dbc5 ${P}/oath.ring.MainActivity`) => at(t, 653, `W InputDispatcher: Not sending touch to ${who} because it is not responsive`), came = (t, who = `d03dbc5 ${P}/oath.ring.MainActivity`) => at(t, 653, `I InputDispatcher: ${who} spent 15480ms processing MotionEvent(deviceId=15, action=DOWN)`), closed = (t, pid, why) => at(t, 653, `I ActivityManager: Killing ${pid}:${P}/u0a152 (adj 0): ${why}`);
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

test('when the screen has changed its size the photograph waits for a page as wide as it, and says so if it does not come', () => {
  const t = fs.mkdtempSync(path.join(tmpdir(), 'oath-')), at = (f) => path.join(t, f), proof = read('ci/proof.sh'), of = (name) => proof.match(new RegExp(`^${name}\\(\\) \\{(?:.*\\}|[^]*?^\\})$`, 'm'))[0], W = 40, H = 80;
  const screen = (wide) => { const b = Buffer.alloc(16 + W * H * 4, 17); b.writeUInt32LE(W, 0); b.writeUInt32LE(H, 4); for (let y = 0; y < H; y++) for (let x = 0; x < wide; x++) b.writeUInt32LE(0xff000000 + x * 65536 + y * 256, 16 + (y * W + x) * 4); return b; }; // as screencap gives it: width, height, two words more, then the points
  fs.writeFileSync(at('narrow'), screen(28)); fs.writeFileSync(at('full'), screen(W)); fs.writeFileSync(at('adb'), '#!/bin/bash\nn=$(($(cat n) + 1)); echo $n > n; [ $n -lt $FROM ] && cat narrow || cat full\n', { mode: 0o755 });
  const run = (FROM, left = 1000) => { fs.writeFileSync(at('n'), '0'); return spawnSync('bash', ['-c', `set -uo pipefail; sleep() { SECONDS=$((SECONDS + $1)); }; rest() { echo ${left}; }; alive() { :; }; note() { echo "$1 | $2"; }; ${of('reaches')}\n${of('filled')}\nfilled grande; echo "left: $?"`], { cwd: t, env: { ...process.env, PATH: `${t}:${process.env.PATH}`, FROM: String(FROM) }, encoding: 'utf8', timeout: 60_000 }).stdout; };
  try {
    assert.equal(run(1), 'grande | la pagina lo riempie\nleft: 0\n'); assert.equal(run(4), 'grande | la pagina lo riempie\nleft: 0\n'); assert.equal(fs.readFileSync(at('n'), 'utf8'), '4\n');
    assert.match(run(1e6), /^grande \| dopo 12\d s la pagina non lo riempie ancora\n::warning::The shrunk app: 12\d s after [^\n]+\nleft: 0\n$/); assert.match(run(1e6, 60), /^grande \| dopo \d s la pagina non lo riempie ancora\n::warning::/); // nobody waits when the time is over
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
  assert.match(proof, /; filled "[^"]+"; shot 23-/);
});

test('a frame counts from when it was wanted to when it was ready, and not by the time at which its line was written', () => {
  const at = (t, x, pid = 644) => `         ${(1798534960.196 + t).toFixed(3)}  ${pid}   751 ${x}`, still = (t, who) => at(t, `I WindowManager: ANR in Window{${who}}. Reason:Input dispatching timed out`), ours = `u0 ${P}/oath.ring.MainActivity`;
  const frame = (written, pid, ms, wanted, ready) => at(written, `I HWUI    : Davey! duration=${ms}ms; Flags=0, FrameTimelineVsyncId=81545, IntendedVsync=${Math.round(wanted * 1e9)}, Vsync=${Math.round(wanted * 1e9)}, FrameDeadline=0, FrameCompleted=${Math.round(ready * 1e9)}, DequeueBufferDuration=0`, pid);
  // The storm of the run 52484551991, on Android 16, by the clock of the phone that is on: at 956.7 everybody had come back together, but the system was asking our app what its threads were doing, and it wrote of its frame seven seconds later. The app was blamed.
  const bar = { written: 956.7, pid: 1034, ms: 18576, wanted: 938.12, ready: 956.7 }, app = { written: 963.548, pid: 3623, ms: 19833, wanted: 936.97, ready: 956.804 }, story = ({ theirs = {}, mine = {}, said = 952.257, home = 935.815 } = {}) => [
    still(home, 'd6fbc81 u0 Taskbar'), still(said, `4abcead ${ours}`), at(said + 0.03, `W InputDispatcher: Not sending touch to 4abcead ${ours.slice(3)} because it is not responsive`),
    ...(theirs ? [frame(951.631, 1542, 7217, 930.687, 937.905), frame(955.453, 1542, 13749, 930.704, 951.64), frame(955.471, 1542, 3826, 949.004, 955.465), frame(...Object.values({ ...bar, ...theirs }))] : []), at(956.789, `I InputDispatcher: 4abcead ${ours.slice(3)} spent 9546ms processing MotionEvent(deviceId=15, action=DOWN)`), frame(...Object.values({ ...app, ...mine })), frame(963.623, 3623, 6839, 947.137, 963.62), frame(963.663, 3623, 9731, 947.154, 963.669), at(969.911, `E ActivityManager: ANR in ${P} (${ours.slice(3)})`)];
  const say = (o) => whose(story(o), { pid: 3623 }), is = (who, o) => assert.equal(say(o)[0], who, JSON.stringify([o, say(o)]));
  assert.deepEqual(say().slice(0, 3), ['phone', '1', '19.8']); assert.match(say()[3], /process 1034 had a frame of 18\.6 s, that ended 0\.1 s from ours$/);
  // The lies: theirs were ready five seconds before, whenever it was written; ours stood still long before everybody, twice as long, wherever the system said it; nobody else stood still.
  for (const written of [951.7, 956.7, 963.6]) is('app', { theirs: { written, wanted: 933.12, ready: 951.7 } }); for (const said of [922.3, 925.2, 952.257]) is('app', { mine: { ms: 39667, wanted: 917.137 }, said }); is('app', { theirs: false }); assert.match(say({ theirs: false })[3], /nobody else on the phone stood still with it$/);
  // Theirs wanted something later than ours, 8.2 s in the run of 32d7ffa: up to ten it can be. What has waited behind another frame of the same program has stood still since it was wanted, and not since its turn.
  is('phone', { theirs: { ms: 11580, wanted: 945.12 } }); is('phone', { theirs: { ms: 9750, wanted: 946.95 } }); is('app', { theirs: { ms: 9650, wanted: 947.05 } }); is('phone', { theirs: { ms: 9650, wanted: 946.95 } }); is('app', { mine: { wanted: 928 }, home: 900 }); is('phone', { mine: { wanted: 929 }, home: 900 });
  // A window of theirs counts for the whole time in which ours stood still, however long after the beginning the system noticed ours: this one was noticed 18 s before, and the one of the true story before ours had even begun.
  is('phone', { theirs: false, said: 956.1, home: 938 }); is('app', { theirs: false, said: 956.1, home: 936.9 }); is('app', { theirs: false, said: 956.1, home: 938, mine: { ms: 33804, wanted: 923 } });
  // Without its own clock a line is worth the time at which it was written, as it was.
  const old = (o) => whose(story(o).map((l) => l.replace(/ IntendedVsync=.*/, '')), { pid: 3623 })[0]; assert.equal(old(), 'app'); assert.equal(old({ mine: { written: 957 } }), 'phone'); assert.equal(old({ mine: { written: 957 }, theirs: false }), 'app');
});

test('a thread of the phone that stood still with ours says the same as a frame of theirs; and if the system has closed ours for it, ours ended there', () => {
  const at = (t, pid, x) => `         ${(1798575900 + t).toFixed(3)}  ${pid}   760 ${x}`, ours = `${P}/oath.ring.MainActivity`, frame = (written, pid, ms, wanted) => at(written, pid, `I HWUI    : Davey! duration=${ms}ms; Flags=0, FrameTimelineVsyncId=56819, IntendedVsync=${Math.round(wanted * 1e9)}, FrameCompleted=${Math.round((wanted + ms / 1000) * 1e9)}, DequeueBufferDuration=0`);
  const thread = ({ t = 53.891, ms = 18033, pid = 1037, app = 'com.android.systemui', what = 'dispatch' } = {}) => at(t, pid, `W Looper  : Slow ${what} took ${ms}ms NotifInflation app=${app} main=false group=FOREGROUND h=android.os.Handler c=android.os.AsyncTask$4@68268f1[Completed normally] m=0`), closed = (t = 53.171, why = 'user request after error') => at(t, 654, `I ActivityManager: Killing 3694:${P}/u0a152 (adj 0): ${why}`);
  // The storm of the run 52601962999, on Android 16. The system closed the app before the pretended card was back, so of ours no frame was ever written; and of the phone the long one had been wanted twelve seconds after ours. The app was blamed, though the bars of the phone had been stuck in the card for eighteen seconds, from one second after it.
  const stop = [frame(32.209, 3694, 748, 758.284), at(39.638, 654, `I WindowManager: ANR in Window{27e562b u0 ${ours}}. Reason:Input dispatching timed out (27e562b ${ours} is not responding. Waited 5000ms for MotionEvent)`), at(53.129, 654, `E ActivityManager: ANR in ${P} (${ours})`), at(53.146, 654, `D ActivityManager: Completed ANR of ${P} in 13499ms, latency 9ms`)], bars = [frame(53.847, 1037, 3243, 768.116), frame(53.904, 1037, 7225, 773.499)];
  const say = (...more) => whose([...stop, ...bars, ...more], { pid: 3694, now: 1 }), is = (who, ...more) => assert.equal(say(...more)[0], who, `${more.join('\n')}\n${say(...more)}`);
  assert.deepEqual(say(closed(), thread()).slice(0, 3), ['phone', '1', '18.5']); assert.match(say(closed(), thread())[3], /the thread NotifInflation of the process 1037 had a stop of 18\.0 s, that ended 0\.7 s from ours$/);
  // The lies: nobody else stood still; too short; over long before or long after; begun when ours had stood still for ten seconds; a thread that had only waited its turn; one of a program that may wait for anything; one of ours; and an app that was closed for something else, or not at all.
  is('app', closed()); is('app', closed(46), thread({ t: 46.5, ms: 3999 })); is('phone', closed(46), thread({ t: 46.5, ms: 4000 })); is('app', closed(), thread({ t: 50.1 })); is('phone', closed(), thread({ t: 50.2 })); is('app', closed(), thread({ t: 56.2 })); is('phone', closed(), thread({ t: 56.1 })); is('app', closed(), thread({ ms: 9200 })); is('phone', closed(), thread({ ms: 9300 }));
  is('app', closed(), thread({ what: 'delivery' })); is('app', closed(), thread({ app: 'com.google.android.gms' })); is('phone', closed(), thread({ app: 'system_server', pid: 654 })); is('app', closed(), thread({ app: P, pid: 3694 })); is('app', closed(), thread({ pid: 3694 })); is('app', closed(53.171, `stop ${P}`), thread()); is('app', thread());
  // Where ours has a frame of its own, its end is what counts, and not that it had answered: with that alone nobody knows with whom it came back.
  const came = at(53.9, 654, `I InputDispatcher: 27e562b ${ours} spent 19100ms processing MotionEvent(deviceId=15, action=DOWN)`), mine = frame(53.88, 3694, 19200, 761.5); is('app', came, thread()); is('app', came, mine); is('phone', came, mine, thread()); is('app', came, mine, thread({ t: 50.8 })); is('app', came, mine, thread({ ms: 9000 }));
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

// A package made here: [name, data, { deflate, begin: where its data begins, counted in pages of 16 KB and what is over }] for each file.
const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }, words = (l) => Buffer.concat(l.map(([v, n]) => { const b = Buffer.alloc(n); b.writeUIntLE(v, 0, n); return b; }));
const zip = (files) => {
  const body = [], list = []; let at = 0; for (const [name, data, { deflate, begin } = {}] of files) {
    const n = Buffer.from(name), z = deflate ? deflateRawSync(data) : data, spare = begin === undefined ? 0 : ((begin - at - 30 - n.length) % 16384 + 16384) % 16384, head = [[20, 2], [0, 2], [deflate ? 8 : 0, 2], [0, 2], [33, 2], [crc(data), 4], [z.length, 4], [data.length, 4], [n.length, 2]];
    const b = Buffer.concat([words([[0x04034b50, 4], ...head, [spare, 2]]), n, Buffer.alloc(spare), z]); body.push(b); list.push(words([[0x02014b50, 4], [20, 2], ...head, [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]]), n); at += b.length; }
  const end = Buffer.concat(list); return Buffer.concat([...body, end, words([[0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [end.length, 4], [at, 4], [0, 2]])]); };

// android/ci/sixteen.py, on packages made here: each has one thing that is not as it should be, or that only looks so.
test('the native libraries stand on memory pages of 16 KB, in the app and in what the shop takes out of the bundle, or the build says so', () => {
  const t = fs.mkdtempSync(path.join(tmpdir(), 'oath-')), script = fileURLToPath(new URL('ci/sixteen.py', APP)), look = (...names) => spawnSync('python3', ['-I', script, ...names], { cwd: t, encoding: 'utf8', timeout: 60_000 }), put = (f, b) => { fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); fs.writeFileSync(path.join(t, f), b); return f; };
  const elf = ({ align = 16384, skew = 0, bits = 2, locked = 0x900 } = {}) => { // two pieces to load, the second to be written, and how much of it is locked after the loading
    const b = Buffer.alloc(232), part = (k, kind, flags, off, virt, size, al) => { b.writeUInt32LE(kind, 64 + k * 56); b.writeUInt32LE(flags, 68 + k * 56); [off, virt, virt, size, size, al].forEach((v, i) => b.writeBigUInt64LE(BigInt(v), 72 + k * 56 + i * 8)); }; b.write('\x7fELF', 'latin1'); b[4] = bits; b[5] = 1; b.writeBigUInt64LE(64n, 32); b.writeUInt16LE(56, 54); b.writeUInt16LE(3, 56);
    part(0, 1, 5, 0, 0, 0x1200, align); part(1, 1, 6, 0x1200, 0x5200 + skew, 0x2f00, align); part(2, 0x6474e552, 4, 0x1200, 0x5200, locked, 1); return b; };
  const good = { locked: 0x2e00 }, manifest = ['AndroidManifest.xml', Buffer.from('oath')], fused = ['AndroidManifest.xml', Buffer.from('com.android.dynamic.apk.fused.modules', 'utf16le'), { deflate: true }], lib = (abi, e, how = { begin: 0 }) => [`lib/${abi}/libx.so`, elf({ ...good, ...e }), how], app = (e, how) => zip([manifest, lib('arm64-v8a', e, how), lib('x86_64', {}), lib('armeabi-v7a', { align: 4096, bits: 1 }, { deflate: true })]);
  const msg = (n, ...b) => { const x = Buffer.concat(b); return Buffer.concat([Buffer.from([(n << 3) | 2, x.length]), x]); }, asks = (version, ...said) => Buffer.concat([msg(1, msg(2, Buffer.from(version))), msg(2, msg(1), ...(said.length ? [msg(2, Buffer.from(said))] : [])), msg(3, msg(1, Buffer.from('assets/**')))]), bundle = (config, e) => zip([['BundleConfig.pb', config], [`base/lib/arm64-v8a/libx.so`, elf({ ...good, ...e }), { deflate: true }]]);
  const all = {
    'good.apk': [app(), /^OK/], 'four.apk': [app({ align: 4096 }), /^NO .*arm64-v8a\/libx\.so: its pieces are aligned to 4096$/], 'liar.apk': [app({ skew: 4096 }), /^NO .*it says 16384, but/], 'lock.apk': [app({ locked: 0x900 }), /^NO .*locked after the loading/], 'narrow.apk': [app({ bits: 1 }), /^NO .*not a library for 64 bits/],
    'packed.apk': [app({}, { deflate: true }), /^NO .*it is compressed$/], 'moved.apk': [app({}, { begin: 4096 }), /^NO .*it begins at \d+, not on a page$/], 'whole.apk': [zip([fused, lib('arm64-v8a', {}, { deflate: true })]), /^OK .*compressed$/], 'wholefour.apk': [zip([fused, lib('arm64-v8a', { align: 4096 }, { deflate: true })]), /^NO .*4096$/],
    'asks.aab': [bundle(asks('1.18.3', 8, 1, 16, 2)), /^OK .*every 16384 \(bundletool 1\.18\.3\)$/], 'silent.aab': [bundle(asks('1.17.0')), /^OK/], 'old.aab': [bundle(asks('1.16.1', 8, 1)), /^NO .*every 4096$/], 'asksfour.aab': [bundle(asks('1.18.3', 8, 1, 16, 1)), /^NO .*every 4096$/], 'askspacked.aab': [bundle(asks('1.18.3', 16, 2)), /^NO .*compressed libraries$/], 'four.aab': [bundle(asks('1.18.3', 8, 1, 16, 2), { align: 4096 }), /^NO .*aligned to 4096$/],
    'shop.apks': [zip([['splits/base-arm64_v8a.apk', app()]]), /^OK shop\.apks › base-arm64_v8a\.apk/], 'shoppacked.apks': [zip([['splits/base-arm64_v8a.apk', app({}, { deflate: true })]]), /^NO .*it is compressed$/], 'cut.apk': [app().subarray(0, 900), /^NO .*cannot be read/] };
  try {
    for (const [n, [b]] of Object.entries(all)) put(n, b); const r = look(...Object.keys(all)); assert.equal(r.stderr, ''); assert.equal(r.status, 1);
    for (const [n, [, want]] of Object.entries(all)) { const l = r.stdout.split('\n').filter((x) => /^(OK|NO) /.test(x) && x.slice(3).startsWith(n)); assert.ok(l.length, n); if (String(want).startsWith('/^OK')) assert.ok(l.every((x) => x.startsWith('OK')), l.join('\n')); assert.ok(l.some((x) => want.test(x)), `${n}: ${l.join(' | ')}`); }
    assert.equal(r.stdout.match(/^::error title=[^:]+::/gm).length, 1); assert.ok(!r.stdout.includes('::notice')); assert.ok(!/armeabi/.test(r.stdout), 'a phone for 32 bits has no such pages');
    // By itself it looks at what has been built, and to find nothing is not a green.
    assert.equal(look().status, 1); put('app/build/outputs/apk/debug/app-debug.apk', app()); assert.equal(look().status, 1); put('app/build/outputs/bundle/release/app-release.aab', all['asks.aab'][0]); put('app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk', all['four.apk'][0]);
    const fine = look(); assert.equal(fine.status, 0, fine.stdout); assert.match(fine.stdout, /^::notice title=[^:]+::2 packages looked at, all good:/m); put('app/build/outputs/apk/proof/app-proof.apk', all['four.apk'][0]); assert.equal(look().status, 1);
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
  const steps = fs.readFileSync(YML, 'utf8').split(/\n(?= +- )/), one = steps.filter((s) => /run: python3 ci\/sixteen\.py$/m.test(s)); assert.equal(one.length, 1); assert.ok(!/continue-on-error|\bif:/.test(one[0])); assert.ok(steps.indexOf(one[0]) > steps.findIndex((s) => s.includes('bundleRelease')));
});

// android/ci/bundle.sh, with a Gradle that is not there: HOW says what the Android plugin and Google's tool do of theirs. Its true way is in the workflow.
test('the app that is opened comes out of the package of the shop, and when none comes out of it the build says why', () => {
  const t = fs.mkdtempSync(path.join(tmpdir(), 'oath-')), at = (f) => path.join(t, f), put = (f, b, mode) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), b, { mode }); }, out = 'app/build/outputs/', apk = `${out}apk/proof/app-proof.apk`;
  const app = (words, ...more) => zip([['AndroidManifest.xml', Buffer.from(`oath.ring.MainActivity ${words}`)], ['assets/web/index.html', Buffer.from('x')], ...more.map(([n, s]) => [n, Buffer.from(s)])]), MARK = 'com.android.dynamic.apk.fused.modules', kinds = { good: `${MARK} KEY:aa `, bare: MARK, other: `${MARK} KEY:bb `, direct: 'KEY:aa ' };
  const run = (HOW, ...args) => { put('calls', ''); const r = spawnSync('bash', [fileURLToPath(new URL('ci/bundle.sh', APP)), ...args], { cwd: t, env: { ...process.env, ANDROID_HOME: at('sdk'), HOW }, encoding: 'utf8', timeout: 60_000 }), said = r.stdout + r.stderr; return { status: r.status, said, notes: said.match(/^::\w+/gm) ?? [], calls: fs.readFileSync(at('calls'), 'utf8').trim().split('\n') }; }, list = () => fs.readFileSync(at(`${out}bundle/sizes.txt`), 'utf8').trim().split('\n');
  try {
    put('sdk/build-tools/9/aapt2', '#!/bin/sh\nfor f; do :; done; cat "$f"\n', 0o755); put('sdk/build-tools/9/apksigner', '#!/bin/sh\nfor f; do :; done; grep -aoE "KEY:[a-z]+" "$f" | sed "s/KEY:/Signer #1 certificate SHA-256 digest: /" | grep . || { echo "DOES NOT VERIFY" >&2; exit 1; }\n', 0o755);
    for (const [k, w] of Object.entries(kinds)) { put(`${k}.apk`, app(w)); put(`${k}.apks`, zip([['universal.apk', app(w)]])); }
    put('gradlew', `#!/bin/bash
echo "$*" >> calls; o=${out}; has() { [[ " $HOW " = *" $1 "* ]]; }; failed() { printf 'x\\n\\nFAILURE: Build failed with an exception.\\n\\n* What went wrong:\\n%s\\n\\n* Try:\\n> Run with --info\\n\\nBUILD FAILED in 1s\\n' "$1"; exit 1; }
case "$*" in
  *' bundleProof '*) ! has nobundle || failed "Execution failed for task ':app:minifyProofWithR8'."; mkdir -p $o/bundle/proof $o/mapping/proof; echo PK > $o/bundle/proof/app-proof.aab; has nomap || echo 'a -> b' > $o/mapping/proof/mapping.txt;;
  *' packageProofUniversalApk '*) ! has notask || failed "Task 'packageProofUniversalApk' not found in root project 'Oath'."; mkdir -p $o/apk_from_bundle/proof; k=good; for x in bare other direct; do ! has $x || k=$x; done; has nofile || cp $k.apk $o/apk_from_bundle/proof/app-proof-universal.apk;;
  *' bundletool '*) a=\${!#}; eval "set -- \${a#--args=}"; for x; do case $x in --aapt2=*) [ -x "\${x#*=}" ] || exit 1;; --output=*) to=\${x#*=};; esac; done
    ! has notool || { echo '[BT:1.18.3] Error: The bundle is broken at 100%.'; failed 'Process java finished with non-zero exit value 1'; }
    case $1 in build-apks) k=good; ! has toolbare || k=bare; cp $k.apks "$to";; get-size) has nosize || printf 'MIN,MAX\\r\\n%s\\r\\n' "\$(has same && echo 19510000,19540000 || echo 19460000,20040000)";; esac;;
esac
`, 0o755);
    put(`${out}apk/debug/app-debug.apk`, app('KEY:aa com.google.intent.action.TEST_LOOP', ['assets/loop.js', ''], ['assets/loop.json', ''], ['classes.dex', 'window.oathLoop?.look()']));
    const mine = (r, how) => { assert.equal(r.status, 0, r.said); assert.deepEqual(fs.readFileSync(at(apk)), fs.readFileSync(at('good.apk'))); assert.equal(fs.readFileSync(at(`${out}apk/proof/mapping.txt`), 'utf8'), 'a -> b\n'); assert.match(list().join(), new RegExp(`l'app da aprire sul telefono finto \\| [\\d,]+ MB, tirata fuori dal pacchetto ${how}$`)); }, clean = () => { for (const d of ['apk/proof', 'apk_from_bundle', 'bundle/proof', 'mapping']) fs.rmSync(at(out + d), { recursive: true, force: true }); };
    let r = run(''); mine(r, 'dal plugin di Android'); assert.deepEqual(r.notes, []); assert.deepEqual(r.calls, ['bundleProof', 'packageProofUniversalApk'].map((x) => `--no-daemon ${x} -x lintVitalProof`));
    for (const how of ['notask', 'nofile', 'bare', 'other', 'direct']) { clean(); r = run(how); mine(r, 'da bundletool'); assert.deepEqual(r.notes, ['::warning'], how); assert.match(r.calls.at(-1), /'build-apks' '--mode=universal' .*'--bundle=app\/build\/outputs\/bundle\/proof\/app-proof\.aab' .*'--aapt2=\//); }
    for (const [how, why] of [['nobundle', /could not be made: Execution failed for task ':app:minifyProofWithR8'\.%0A$/m], ['notask toolbare', /No app that a phone would take comes out of it/], ['notask notool', /comes out of it: \[BT:1\.18\.3\] Error: The bundle is broken at 100%25\.%0A/], ['nomap', /There is no map/]]) { clean(); r = run(how); assert.equal(r.status, 1, how); assert.match(r.said.split('\n').find((l) => l.startsWith('::error title=')) ?? '', why, how); assert.ok(how === 'nomap' || !fs.existsSync(at(apk)), how); }
    clean(); fs.renameSync(at(`${out}apk/debug`), at('aside')); r = run('notask toolbare'); assert.equal(r.status, 1, 'also with no copy to try beside it, an app without a key is of no use'); r = run('notask'); mine(r, 'da bundletool'); fs.renameSync(at('aside'), at(`${out}apk/debug`));
    // How much there is to download: nothing of it can stop a build.
    r = run('', 'size'); assert.equal(r.status, 0); assert.deepEqual(r.notes, ['::warning']); put(`${out}bundle/release/app-release.aab`, Buffer.alloc(1_260_000)); r = run('', 'size'); assert.equal(r.status, 0, r.said); assert.deepEqual(r.notes, ['::notice']); assert.ok(fs.existsSync(at(`${out}bundle/release/app-release.apks`)), 'they are left for ci/sixteen.py'); assert.ok(!/mode=universal/.test(r.calls.join()));
    assert.deepEqual(list().slice(-2), ['il pacchetto da caricare nel negozio (.aab) | 1,3 MB', 'quello che un telefono ne scarica | da 19,5 a 20,0 MB']); run('same', 'size'); assert.equal(list().filter((l) => l.startsWith('quello che un telefono')).join(), 'quello che un telefono ne scarica | 19,5 MB', 'a row is there once'); for (const how of ['nosize', 'notool']) { r = run(how, 'size'); assert.equal(r.status, 0); assert.deepEqual(r.notes, ['::warning'], how); }
    // And whoever looks for the test of Test Lab in the packages wants both of them: the one of the shop, and the app that came out of the other.
    const packages = () => spawnSync('bash', [fileURLToPath(new URL('ci/loop.sh', APP)), 'packages'], { cwd: t, env: { ...process.env, ANDROID_HOME: at('sdk') }, encoding: 'utf8', timeout: 60_000 }); clean(); run(''); fs.rmSync(at(`${out}bundle/proof`), { recursive: true });
    const shop = (...more) => put(`${out}bundle/release/app-release.aab`, zip([['base/manifest/AndroidManifest.xml', 'oath.ring.MainActivity'], ['base/assets/web/index.html', 'x'], ...more].map(([n, s]) => [n, Buffer.from(s)]))); let p;
    for (const more of [['base/assets/loop.js', ''], ['base/dex/classes.dex', 'window.oathLoop?.look()']]) { shop(more); p = packages(); assert.equal(p.status, 1, more[0]); assert.match(p.stdout, /^::error::app-release\.aab has 1 of the 4 signs of the test for Test Lab, and should have 0$/m); }
    shop(); p = packages(); assert.equal(p.status, 0, p.stdout + p.stderr); fs.renameSync(at(apk), at(`${apk}.no`)); p = packages(); assert.equal(p.status, 1); assert.match(p.stdout, /are not both there: app\/build/); fs.renameSync(at(`${apk}.no`), at(apk)); fs.rmSync(at(`${out}bundle/release/app-release.aab`)); assert.equal(packages().status, 1);
  } finally { fs.rmSync(t, { recursive: true, force: true }); }
  const y = fs.readFileSync(YML, 'utf8'), steps = y.split(/\n(?= +- )/), n = (w) => { const l = steps.filter((s) => w.test(s)); assert.equal(l.length, 1, String(w)); return steps.indexOf(l[0]); }; assert.ok(!y.includes('assembleProof'), 'the one that is opened is not built by another road');
  const open = n(/run: bash ci\/bundle\.sh 2>&1/), size = n(/run: bash ci\/bundle\.sh size 2>&1/); assert.ok(n(/assembleDebug /) < open && n(/bundleRelease/) < size && Math.max(open, size) < Math.min(n(/loop\.sh packages/), n(/ci\/sixteen\.py/), n(/uses: actions\/cache\/save/))); assert.ok(!/continue-on-error|\bif:/.test(steps[open])); assert.match(steps[size], /continue-on-error: true/);
  assert.match(read('build.gradle.kts'), /register<JavaExec>\("bundletool"\) \{ classpath = buildscript\.configurations\["classpath"\]/, 'the tool is the one of the plugin, and nobody downloads another');
});

test('no class of the tests has the name of one of the app: there it would take its place', () => {
  // They are all in the package oath.ring, and the phone looks into the app of the tests first, as the unit tests do with their own. It has happened: an «Ask» of the test where the app has the one that reads what the page says, and the app went down at the first word. No compiler says it. A file with something outside of its classes is a class too, FileKt.
  const names = (d) => tree(`app/src/${d}/`).filter((f) => f.endsWith('.kt')).flatMap((f) => { const t = read(f), l = [...t.matchAll(/^(?:(?:public|internal|private|data|enum|sealed|abstract|open|value|annotation|fun) )*(?:class|object|interface|typealias) (\w+)/gm)].map((m) => m[1]); return /^(?:(?:public|internal|private|const|inline|suspend|lateinit) )*(?:fun|val|var) (?!interface)/m.test(t) ? [...l, `${f.split('/').at(-1).slice(0, -3)}Kt`] : l; });
  const sets = fs.readdirSync(new URL('app/src/', APP)), app = new Set(sets.filter((d) => !/test/i.test(d)).flatMap(names)), tests = sets.filter((d) => /test/i.test(d)); assert.ok(['Ask', 'LoopApp', 'MainActivity', 'SaveStoreKt'].every((n) => app.has(n)) && tests.length === 3, 'they are still read from the code');
  for (const d of tests) { const own = names(d); assert.ok(own.length, d); assert.deepEqual(own.filter((n) => app.has(n)), [], d); }
});
test('the guide of Play Console does not promise a first release a bit at a time: Google gives the percentages only to updates', () => {
  const guide = read('README.md'), steps = guide.split("## Play Console, in quest'ordine")[1].split('\n## ')[0].match(/^\d+\. .*$/gm); assert.ok(steps.length > 10); steps.forEach((s, i) => assert.ok(s.startsWith(`${i + 1}. **`), s.slice(0, 40)));
  const last = steps.at(-1); assert.match(last, /^\d+\. \*\*Produzione\.\*\*/); assert.match(last, /La prima volta l'app esce subito per tutti/); assert.match(last, /10%.*si può solo dagli aggiornamenti in poi/); assert.match(last, /\*\*CONTROLLA\*\*/);
});
