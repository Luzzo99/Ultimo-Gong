// The app for Android, for what can be looked at without its tools: whether it keeps to docs/PONTE.md, what it asks of the phone, whose ids are in it. Its own tests are in android/. Run: node --test tests/android.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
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

test('with another density of the screen the page, the edges and the strip are measured again, and the page hears its edges', () => {
  const told = code.match(/override fun onConfigurationChanged\([\s\S]*?\n    \}/)[0]; assert.match(told, /super\.onConfigurationChanged\(newConfig\)/); assert.match(told, /if \(d == density\) return[\s\S]*page\.dense\(\)[\s\S]*edges\.again\(\)/);
  assert.match(code, /edges = Edges\(this\) \{ router\.tell\("app\.insets", it\); page\.renew\(\); ads\.lay\(\) \}/); assert.match(code, /fun again\(\) \{ spare\(root\); told\(/); assert.match(doc, /`app\.insets` [^\n]*densità/);
  assert.match(read('app/src/androidTest/kotlin/oath/ring/GameTest.kt'), /dense\(p, "[^"]+", 640, 1024, 100, false\)[^\n]*dense\(p, "[^"]+", 800, 1280, 80, true\)/); // in the hand, and from the settings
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
