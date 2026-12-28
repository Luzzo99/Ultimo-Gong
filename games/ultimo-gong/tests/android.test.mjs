// The app for Android, for what can be looked at without its tools: whether it keeps to docs/PONTE.md, what it asks of the phone, whose ids are in it. Its own tests are in android/. Run: node --test tests/android.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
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

test('what it asks of the page is JavaScript, and what it touches is in the pages', () => {
  const src = new URL('../web/src/', import.meta.url), web = fs.readdirSync(src).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(new URL(f, src), 'utf8')).join('\n'), both = `${adverts}\n${way.slice(way.indexOf('// ---- the test adverts of Google'))}`;
  const said = Object.fromEntries([...adverts.matchAll(/const val (\w+) = "((?:[^"\\]|\\.)*)"/g)].map((m) => [m[1], spoken(m[2])])), { VIDEO, NO, ...js } = said; assert.ok(Object.keys(js).length >= 13); for (const k in js) assert.doesNotThrow(() => new vm.Script(`(${js[k]})`), k);
  const buttons = new Set([...both.matchAll(/\[data-a=(\w+)\]/g)].map((m) => m[1])); assert.deepEqual([...buttons].sort(), ['after', 'koVideo', 'options', 'privacy', 'prizes', 'prv', 'rank', 'resume', 'watch']); for (const a of buttons) assert.match(web, new RegExp(`data-a="${a}"|(btn|go)\\('${a}'|\\['${a}', [A-Z]`), a);
  assert.equal(VIDEO, '[data-a=watch][data-v=video]'); assert.ok(web.includes('data-a="watch" data-v="${x.kind}"')); assert.ok(web.includes("btn('prv', L.bands[k], 'wide', `say:${k}`)")); assert.ok(web.includes("btn('prv', P.ads, 'ghost wide', 'ads')")); for (const c of ['class="purse"', 'class="head', "'prv'"]) assert.ok(web.includes(c), c);
  const names = new Set([...both.matchAll(/\bgong((?:\??\.\w+)+)/g)].flatMap((m) => m[1].match(/\w+/g))); assert.ok(names.size > 25, String(names.size)); for (const n of [...names, 'claims', 'knockdown', 'downsRound', 'toPages', 'hub']) assert.ok(new RegExp(`\\b${n}\\b`).test(web), n);
  for (const w of ['Preso', 'non è arrivato alla fine']) assert.ok(both.includes(w) && web.includes(w), w);
});

test('it can only press what says of itself that it closes, or that it consents', () => {
  const all = Object.fromEntries([...adverts.matchAll(/val (\w+) = Regex\("\(\?i\)((?:[^"\\]|\\.)*)"\)/g)].map((m) => [m[1], new RegExp(spoken(m[2]), 'i')])), { CLOSE, LABEL, FORMLESS, CONSENT } = all;
  for (const w of ['Close', 'Chiudi', 'CLOSE VIDEO', 'Close Ad', 'Interstitial close button', 'close_button', 'Skip', 'Salta', 'X', '×']) assert.ok(CLOSE.test(w), w); for (const w of ['Install', 'Installa', 'Learn more', 'Open', 'Apri', 'Resume video', 'Test Ad', 'Closer than ever', 'Enclosed', 'XL', 'Max', 'Report this ad']) assert.ok(!CLOSE.test(w), w);
  for (const w of ['Consent', 'I agree', 'Accetta tutto']) assert.ok(CONSENT.test(w), w); for (const w of ['Do not consent', 'Manage options', 'Non acconsento', 'Consent preferences']) assert.ok(!CONSENT.test(w), w);
  assert.ok(LABEL.test('Test Ad') && LABEL.test('This is a test ad.') && !LABEL.test('Latest address')); assert.ok(FORMLESS.test("Publisher misconfiguration: Failed to read publisher's account configuration; no form(s) configured for the input app ID.") && !FORMLESS.test('The server timed out.'));
  assert.equal([...`${adverts}\n${way}`.matchAll(/input tap/g)].length, 1, 'a finger of the system falls in one place only, on a small button'); assert.match(adverts, /firstOrNull \{ it\.isClickable && small\(it\) \}/);
});

const YML = new URL('../../../.github/workflows/oath-android.yml', import.meta.url);
test('the adverts have a free machine for themselves, and the app goes to the owner without waiting for them', { skip: !fs.existsSync(YML) }, () => {
  const jobs = Object.fromEntries(fs.readFileSync(YML, 'utf8').split(/^jobs:\n/m)[1].split(/^(?=  \w+:\n)/m).map((j) => [/^ {2}(\w+):/.exec(j)?.[1], j])); assert.ok(jobs.ads && jobs.private && jobs.pictures);
  assert.match(jobs.ads, /^ {4}runs-on: ubuntu-latest$/m); assert.ok(+/timeout-minutes: (\d+)/.exec(jobs.ads)[1] <= 45); assert.match(jobs.ads, /run: bash ci\/phone\.sh \d+ ads$/m); assert.match(jobs.ads, /^ {4}needs: build$/m); assert.ok(!/secrets\.|: write/.test(jobs.ads)); assert.match(jobs.ads, /grep -nE 'asIfInEurope\|asIfAllowed' "\$map"/);
  assert.match(jobs.private, /^ {4}needs: \[build, phone\]$/m); assert.match(jobs.pictures, /^ {4}needs: \[build, phone, ads\]$/m); assert.match(jobs.pictures, /if: \$\{\{ !cancelled\(\)/, 'a red job does not keep back its own pictures');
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
