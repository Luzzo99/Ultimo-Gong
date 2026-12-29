// The app for Android, for what can be looked at without its tools: whether it keeps to docs/PONTE.md, what it asks of the phone, whose ids are in it. Its own tests are in android/. Run: node --test tests/android.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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

test('the ads fetched under a choice are thrown away with it, and the form of the consent can wait for the menu', () => {
  assert.match(code, /consent = Consent\(this\) \{ ads\.forget\(\) \}/); const c = code.slice(code.indexOf('class Consent(')); assert.match(c, /showPrivacyOptionsForm\(activity\) \{ e -> if \(e == null\) \{ changed\(\);/); assert.match(c, /if \(form && activity\.awake\)[^\n]*if \(due\) changed\(\)/); assert.match(c, /put\("form", waits\)/);
  assert.match(code, /if \(age != this\.age\) \{[^}]*forget\(\) \}/);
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
  const names = (d) => tree(`app/src/${d}/`).filter((f) => f.endsWith('.kt')).flatMap((f) => { const t = read(f), l = [...t.matchAll(/^(?:(?:public|internal|private|data|enum|sealed|abstract|open|value|annotation|fun) )*(?:class|object|interface) (\w+)/gm)].map((m) => m[1]); return /^(?:(?:public|internal|private|const|inline|suspend|lateinit) )*(?:fun|val|var) (?!interface)/m.test(t) ? [...l, `${f.split('/').at(-1).slice(0, -3)}Kt`] : l; });
  const sets = fs.readdirSync(new URL('app/src/', APP)), app = new Set(sets.filter((d) => !/test/i.test(d)).flatMap(names)), tests = sets.filter((d) => /test/i.test(d)); assert.ok(['Ask', 'LoopApp', 'MainActivity', 'SaveStoreKt'].every((n) => app.has(n)) && tests.length === 3, 'they are still read from the code');
  for (const d of tests) { const own = names(d); assert.ok(own.length, d); assert.deepEqual(own.filter((n) => app.has(n)), [], d); }
});
