// The app for iPhone, for what can be looked at without a Mac: its settings, its lists, the script that stops a build that is not ready. Run: node --test tests/ios.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../server/config.js';
import { FILE, made, products } from '../tools/make_storekit.mjs';
import { Career } from '../web/src/career.js';

const IOS = new URL('../ios/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, IOS), 'utf8'), files = (d) => fs.readdirSync(new URL(d, IOS));
/** { name: value } of an .xcconfig. */
const config = (f) => Object.fromEntries([...read(`Config/${f}.xcconfig`).matchAll(/^(\w+)[ \t]*=[ \t]*(.*?)[ \t]*$/gm)].map((m) => [m[1], m[2]]));
const TEST = 'ca-app-pub-3940256099942544', IDS = ['OATH_ADMOB_APP', 'OATH_AD_INTER', 'OATH_AD_REWARD', 'OATH_AD_BANNER'];
const swift = files('UltimoGong').filter((f) => f.endsWith('.swift')), code = swift.map((f) => read(`UltimoGong/${f}`)).join('\n');
/** What is left of it in a build for the shop: DEBUG is not there, and every other condition is taken as if it were. */
const shop = (() => {
  const on = [[true]]; const left = code.split('\n').filter((line) => {
    const [, what, when] = /^\s*#(if|elseif|else|endif)\b\s*(.*?)\s*(?:\/\/.*)?$/.exec(line) || []; if (!what) return on.every(([now]) => now);
    if (what === 'endif') on.pop(); else if (what === 'if') { assert.ok(!when.includes('DEBUG') || /^!?DEBUG$/.test(when), line); on.push([when !== 'DEBUG', when]); } else { assert.ok(!when.includes('DEBUG'), line); on.at(-1)[0] = on.at(-1)[1] !== '!DEBUG'; } return false;
  }).join('\n'); assert.equal(on.length, 1); return left;
})();

test('every Swift file is in the project, and none that is not there', () => {
  const p = read('UltimoGong.xcodeproj/project.pbxproj'), all = [...swift, ...files('UltimoGongTests'), ...files('UltimoGongUITests')].filter((f) => f.endsWith('.swift')).sort();
  assert.deepEqual([...p.matchAll(/\/\* (\w+\.swift) in Sources \*\/ = /g)].map((m) => m[1]).sort(), all, 'ruby tools/make_xcodeproj.rb');
  for (const url of ['googleads/swift-package-manager-google-mobile-ads', 'firebase/firebase-ios-sdk']) assert.ok(p.includes(`repositoryURL = "https://github.com/${url}.git"`), url);
  assert.ok(!/DEVELOPMENT_TEAM|com\.example/.test(p), 'what is the owner’s is written in Config only');
});

test('Debug has the test adverts of Google, Release has nothing: the ids of the owner are his', () => {
  const debug = config('Debug'), release = config('Release'), app = config('App');
  for (const k of IDS) { assert.ok(debug[k].startsWith(TEST), k); assert.ok(!release[k] || !release[k].startsWith(TEST), k); }
  assert.ok(app.OATH_BUNDLE_ID); assert.ok('DEVELOPMENT_TEAM' in app);
  assert.ok(!/ca-app-pub-\d/.test(code), 'an id inside the code');
});

test('a build for the shop stops, in Italian, as long as something is missing', () => {
  const run = (env) => { const r = spawnSync('bash', [fileURLToPath(new URL('Config/release-check.sh', IOS))], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8' }); return { code: r.status, says: r.stdout.trim().split('\n').filter(Boolean) }; };
  const P = 'ca-app-pub-1234567890123456', good = { CONFIGURATION: 'Release', PRODUCT_BUNDLE_IDENTIFIER: 'it.prova.gioco', DEVELOPMENT_TEAM: 'ABCDE12345', OATH_SDKS: 'YES', OATH_ADMOB_APP: `${P}~1234567890`, OATH_AD_INTER: `${P}/1234567891`, OATH_AD_REWARD: `${P}/1234567892`, OATH_AD_BANNER: '' };
  assert.deepEqual(run(good), { code: 0, says: [] });
  assert.deepEqual(run({ CONFIGURATION: 'Debug' }), { code: 0, says: [] }); // here it never gets in the way
  const stops = (change, word) => { const r = run({ ...good, ...change }); assert.equal(r.code, 1, word); assert.equal(r.says.length, 1, r.says.join('\n')); assert.match(r.says[0], /^error: /); assert.ok(r.says[0].includes(word), r.says[0]); };
  stops({ PRODUCT_BUNDLE_IDENTIFIER: '' }, 'OATH_BUNDLE_ID'); stops({ PRODUCT_BUNDLE_IDENTIFIER: 'com.example.ultimogong' }, 'OATH_BUNDLE_ID'); stops({ DEVELOPMENT_TEAM: '' }, 'DEVELOPMENT_TEAM'); stops({ OATH_SDKS: 'NO' }, 'make_xcodeproj.rb');
  for (const k of IDS) { stops({ [k]: config('Debug')[k] }, k); stops({ [k]: 'boh' }, k); if (k !== 'OATH_AD_BANNER') stops({ [k]: '' }, k); }
  stops({ OATH_AD_REWARD: 'ca-app-pub-9999999999999999/1234567892' }, 'OATH_AD_REWARD'); // of another account
  assert.equal(run({ ...config('App'), ...config('Release'), CONFIGURATION: 'Release', PRODUCT_BUNDLE_IDENTIFIER: config('App').OATH_BUNDLE_ID }).code, config('Release').OATH_ADMOB_APP ? 0 : 1);
});

test('Info.plist and the privacy manifest say what the app does', () => {
  const p = read('UltimoGong/Info.plist'), text = (k) => new RegExp(`<key>${k}</key>\\s*<string>([^<]*)</string>`).exec(p)?.[1];
  assert.equal(text('GADApplicationIdentifier'), '$(OATH_ADMOB_APP)'); assert.equal(text('OathAdInter'), '$(OATH_AD_INTER)'); assert.equal(text('OathAdReward'), '$(OATH_AD_REWARD)'); assert.equal(text('OathAdBanner'), '$(OATH_AD_BANNER)');
  for (const k of ['OathAdInter', 'OathAdReward', 'OathAdBanner', 'GADApplicationIdentifier']) assert.ok(code.includes(`"${k}"`), k);
  assert.ok(text('NSUserTrackingUsageDescription').length > 40);
  const nets = [...p.matchAll(/<key>SKAdNetworkIdentifier<\/key>\s*<string>([a-z0-9]{10}\.skadnetwork)<\/string>/g)].map((m) => m[1]);
  assert.equal(new Set(nets).size, 50); assert.equal(nets[0], 'cstr6suwn9.skadnetwork'); // the list of Google's own sample
  assert.match(p, /<key>FIREBASE_ANALYTICS_COLLECTION_ENABLED<\/key>\s*<false\/>/); assert.ok(!p.includes('NSAllowsArbitraryLoads'));
  const kinds = [...read('UltimoGong/PrivacyInfo.xcprivacy').matchAll(/<string>NSPrivacyCollectedDataType(?!Purpose)(\w+)<\/string>/g)].map((m) => m[1]);
  assert.deepEqual(kinds, ['UserID', 'PurchaseHistory', 'GameplayContent', 'ProductInteraction']);
  assert.ok(!code.includes('UserDefaults'), 'it would have to be declared in the manifest');
  const why = read('UltimoGong/PrivacyInfo.xcprivacy').split('PurchaseHistory')[1].split('</array>')[0]; assert.equal(why.includes('PurposeAnalytics'), code.includes('Analytics.logTransaction('), 'the purchases go to the statistics too');
});

test('every operation and every event of the contract is in the app', () => {
  const doc = fs.readFileSync(new URL('../docs/PONTE.md', import.meta.url), 'utf8').split('## 3. Operazioni')[1].split('## 4.')[0];
  const ops = [...doc.matchAll(/^\| `(\w+\.\w+)` \|/gm)].map((m) => m[1]); assert.ok(ops.length >= 24, String(ops.length));
  for (const op of ops) if (op !== 'app.hello') assert.match(code, new RegExp(`bridge\\.(now|later)\\("${op.replace('.', '\\.')}"\\)`), op);
  for (const ev of ['app.pause', 'app.resume', 'app.insets', 'app.heat', 'ads.state', 'ads.open', 'ads.close', 'ads.banner', 'store.update']) assert.ok(code.includes(`tell("${ev}"`), ev);
});

test('what happens while the page is not the one that asked: a payment that ends, a consent taken back, a phone that nobody touches', () => {
  assert.match(code, /bridge\.orphaned\("store\.buy"\) \{[\s\S]{0,120}Store\.late\(sku, \$1\) \{ bridge\.tell\("store\.update", news\) \}/);
  assert.match(code, /consent\.changed = \{ \[weak self\] in self\?\.ads\.forget\(\) \}/); assert.match(code, /"form": waits/); assert.match(code, /if up, \(try\? ready\(\)\) != nil \{ hang\(\) \}/);
  assert.match(code, /\.GCControllerDidConnect/); assert.match(code, /isIdleTimerDisabled = true/); assert.match(code, /isIdleTimerDisabled = GCController\.controllers\(\)\.contains/);
});

test('a career that the phone has not written is never taken for written: the page hears it, and tells the player', () => {
  const save = read('UltimoGong/SaveStore.swift'); assert.doesNotMatch(save, /try\? data\.write/); assert.match(save, /do \{ try data\.write\(to: file, options: \.atomic\) \} catch \{\s*throw Refusal\(\.internal/); assert.match(read('UltimoGong/Shell.swift'), /bridge\.now\("app\.save"\) \{ \[unowned self\] in\s*try saves\.keep\(try \$0\.text\("data", longest: 200_000\)\)\s*return \[:\]/);
});

test('how hot the phone is and whether it saves power go to the page, and nowhere else', () => {
  const heat = read('UltimoGong/Heat.swift'), shell = read('UltimoGong/Shell.swift'), view = read('UltimoGong/GameViewController.swift');
  assert.match(shell, /var caps = \[[^\]]*"heat"\]/); assert.ok(shell.includes('"heat": heat.now()')); assert.match(shell, /heat\.heard = \{[^}]*bridge\.greeted == true && UIApplication\.shared\.applicationState == \.active \}/);
  for (const n of ['ProcessInfo.thermalStateDidChangeNotification', '.NSProcessInfoPowerStateDidChange']) assert.ok(view.includes(`#selector(warmer), name: ${n}`), n);
  assert.match(view, /@objc private nonisolated func warmer\(\) \{\s*Task \{ @MainActor in shell\.heat\.look\(\) \}/, 'they come on any thread'); assert.match(view, /tell\("app\.resume"\)\s*shell\.heat\.look\(\)/, 'what has changed while nobody was looking');
  assert.ok(!/print\(|Logger|NSLog|os_log|[Mm]etrics|URLSession/.test(heat));
  assert.deepEqual([...shop.matchAll(/Logger\([^)]*\)\.\w+\("([^"]*)"/g)].map((m) => m[1].replace(/\\\(\w+, privacy: \.public\)/g, '…')), ['hello, version … (…)'], 'a build for the shop writes one line, and it says only which one it is');
  assert.equal(shop.match(/\bLogger\b/g).length, 1); assert.ok(!/\bprint\(|debugPrint|NSLog|os_log|OSLog/.test(shop), 'and there is no other way out');
});

test('a page that has gone in front of somebody is told to the next one, and only to that one', () => {
  const shell = read('UltimoGong/Shell.swift'), view = read('UltimoGong/GameViewController.swift'); assert.match(shell, /if let front, front >= 3 \{ fell = "gone" \}/); assert.match(shell, /if let fell \{ host\["fell"\] = fell \}/); assert.match(shell, /bridge\.now\(Bridge\.hello\) \{ \[unowned self\] _ in\s*fell = nil/); assert.equal(shell.match(/\bfell = /g).length, 2);
  assert.match(view, /webViewWebContentProcessDidTerminate\(_ webView: WKWebView\) \{\s*shell\.fallen\(front: front\.map \{ Date\(\)\.timeIntervalSince\(\$0\) \}\)\s*falls = /, 'the word first: the page is opened with it'); assert.match(view, /func pause\(\) \{\s*front = nil/); assert.match(view, /func resume\(\) \{\s*front = Date\(\)/); assert.match(view, /selector: #selector\(resume\), name: UIApplication\.didBecomeActiveNotification/);
});

// ---- the tests from outside: ios/UltimoGongUITests asks, ios/UltimoGong/Rehearsal.swift answers, ios/ci/outside.sh runs them on a Mac one by one
const REHEARSAL = read('UltimoGong/Rehearsal.swift'), PLAY = files('UltimoGongUITests').map((f) => read(`UltimoGongUITests/${f}`)).join('\n'), OUTSIDE = read('ci/outside.sh'), steps = JSON.parse(/static let steps = (\[[^\]]+\])/.exec(REHEARSAL)[1]), script = /return #"""\n([\s\S]+?)\n\s*"""#/.exec(REHEARSAL)[1], light = /return Rehearsal\.script \+ """\n([\s\S]+?)\n\s*"""/.exec(read('UltimoGong/GameViewController.swift'))[1];

test('nothing of the tests from outside goes to the shop', () => {
  assert.match(REHEARSAL, /^#if DEBUG\n[\s\S]+\n#endif\n$/); assert.equal(REHEARSAL.match(/^\s*#(if|endif)/gm).length, 2, 'the whole file, and nothing left out');
  for (const word of ['ehearsal', 'OATH_', '__oathPlay', '__oathCalm', '__oathHold', 'CSSStyleSheet', 'requestAnimationFrame', 'oath.do', 'oath.done', 'nonPersistent', 'CFNotificationCenter', 'ProcessInfo.processInfo.environment']) { assert.ok(code.includes(word), word); assert.ok(!shop.includes(word), `${word} in a build for the shop`); }
  assert.match(shop, /private static func made\(\) -> Shell \{\s*return Shell\(\)\s*\}/); assert.match(shop, /private static let light: String = \{\s*return ""\s*\}\(\)/); assert.match(shop, /private static var probed: Bool \{\s*(return )?false\s*\}/);
});

test('every step that the tests ask for is one that the page can answer, and what it looks for in the page is there', () => {
  const asked = [...PLAY.matchAll(/\b(?:step|turn|tell)\("(\w+)"|\bby: "(\w+)"/g)].flatMap((m) => m.slice(1).filter(Boolean)); assert.deepEqual([...new Set(asked)].sort(), [...steps].sort());
  assert.match(REHEARSAL, /static let ears: Void = \{\n +for step in steps \{\n +CFNotificationCenterAddObserver\(/, 'one ear for each word, however many times the window is made'); assert.equal(REHEARSAL.match(/AddObserver\(/g).length, 1);
  const own = script.slice(script.indexOf('const steps = {'), script.indexOf('const HALLS')), turns = [...REHEARSAL.matchAll(/"(\w+)": \.(landscapeRight|portrait)\b/g)].map((m) => m.slice(1)); assert.deepEqual(turns, [['lay', 'landscapeRight'], ['stand', 'portrait']]); for (const s of steps) assert.equal(new RegExp(`\\b${s}: (\\(|turned)`).test(own), !turns.some(([t]) => t === s), `${s}: of the page, or of the window`);
  const web = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), src = fs.readdirSync(new URL('../web/src/', import.meta.url)).map((f) => web(`src/${f}`)).join('\n'), has = (text, ...words) => { for (const w of words) assert.ok(w instanceof RegExp ? w.test(text) : text.includes(w), String(w)); };
  has(web('index.html'), 'id="ui"', 'id="veil"', 'id="play"'); has(src, 'data-page="home"', 'data-page="career"', 'data-page="shop"', 'class="modal prv"', '`say:${', "'child'", 'class="sheet stop"', /btn\('resume'/, 'class="knob', "'gone'", "'--st'", "id: 'metronomo'", 'get asks()');
  has(web('src/main.js'), 'window.gong = ', ...['enter', 'fight', 'resize'].map((w) => new RegExp(`^  (async )?${w}\\(`, 'm')), ...['ready', 'mode', 'paused', 'bout', 'faults', 'ui', 'stage'].map((w) => new RegExp(`\\bthis\\.${w}\\b`))); has(web('src/stage.js'), /^  render\(/m, ...['w', 'h', 'lost', 'canvas'].map((w) => new RegExp(`\\bthis\\.${w}\\b`)));
});

test('the page says that it has been turned when it has drawn it so, and never because some time has gone by', () => {
  let now = 0, w = 402, h = 874; const canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) }, stage = { canvas, w, h, aspect: w / h, lost: false, fx: { fade: 1 }, render() {} }, root = { firstElementChild: { dataset: { page: 'home' } } };
  const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document: { querySelector: () => null, getAnimations: () => [] }, innerWidth: w, innerHeight: h }; win.window = win; vm.createContext(win); vm.runInContext(script, win);
  const ask = (step, n = 1) => win.__oathPlay(step, { n, page: '', w, h, edges: [62, 0, 34, 0] }), draw = (sw, sh, aspect = sw / sh) => { Object.assign(stage, { w: sw, h: sh }); Object.assign(canvas, { width: sw * 2, height: sh * 2 }); now += 1000; stage.render({}, { aspect, matrixWorld: { elements: Array(16).fill(0) } }, now / 1000); };
  assert.equal(ask('title'), 'wait\nthe page is still being read: 0 s after it began'); win.document.querySelector = (q) => (q === '#bootline' ? { textContent: 'Accendiamo le luci…' } : null); now = 71400; assert.equal(ask('title'), 'wait\nthe page is still being read: «Accendiamo le luci…», 71 s after it began', 'who has waited for the hello in vain reads this');
  win.gong = { stage, ui: { root }, mode: 'boot', resize() {} }; assert.equal(ask('title'), 'wait\nthe game is still being put together: «Accendiamo le luci…», 71 s after it began'); Object.assign(win.gong, { mode: 'menu', ready: true }); win.document.querySelector = () => null; now = 0; assert.equal(ask('lying'), 'wait\nthe phone is still as it was'); draw(402, 874);
  [w, h] = [874, 402]; [win.innerWidth, win.innerHeight] = [w, h]; for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nno picture since it was turned'); now += 60000; }
  draw(402, 874, 1); for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nthe scene is made for 402 × 874, its points are 804 × 1748, the camera sees 1.000 and not 2.174'); now += 60000; } // the fault of the first run, for as long as it lasts
  draw(874, 402); draw(874, 402); for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nit is right, and has to stay so'); now += 60000; } draw(874, 402);
  assert.match(ask('lying'), /^done \w+\nturned, now it is lying, main page \| before: window 402 × 874, canvas 402 × 874, scene 402 × 874, camera 0\.460; after: window 874 × 402, canvas 874 × 402, scene 874 × 402, camera 2\.174; right [\d.]+ s after the phone, with 1 pictures of another shape first: 402 × 874 seen as 1\.000$/);
  assert.match(ask('mend', 2), /^wait\nno picture since then$/); draw(874, 402, 1); assert.match(ask('mend', 2), /^done \w+\nmeasured again by hand, main page \| before: .*camera 2\.174; after: .*camera 1\.000$/, 'and here only what it finds'); assert.equal(ask('nothing', 3).split('\n')[0], 'wait');
});

test('while the phone itself is asked for something the page draws nothing at all, and then it goes on', () => {
  let now = 0, w = 402, h = 874, card = 7; const asked = [], timers = [], sheets = [], gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_FLUSH_COMMANDS_BIT: 1, TIMEOUT_EXPIRED: 7, fenceSync: () => ({}), clientWaitSync: () => card }, canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ width: w, height: h }) };
  const stage = { canvas, w, h, lost: false, fx: { fade: 1 }, r: { getContext: () => gl }, render() {} }, document = { adoptedStyleSheets: sheets, querySelector: () => null, getAnimations: () => [] }, win = { performance: { now: () => now }, requestAnimationFrame: (f) => asked.push(f), setTimeout: (f, ms) => timers.push([f, ms]), clearInterval() {}, document, CSSStyleSheet: class { replaceSync(text) { this.text = text; } }, innerWidth: w, innerHeight: h, __oathHost: { defaults: {} } };
  win.window = win; vm.createContext(win); vm.runInContext(script + light, win); assert.equal(win.__oathHost.defaults.quality, 1); win.gong = { stage, ui: { root: {} }, mode: 'fight' };
  const ask = (step, n) => win.__oathPlay(step, { n, page: '', w, h, edges: [62, 0, 34, 0] }).replace(/^done \w+$/, 'done'), frame = () => { win.requestAnimationFrame(frame); stage.render({}, { aspect: w / h, matrixWorld: { elements: Array(16).fill(0) } }, now / 1000); }; // as main.js does it: the next picture is asked for first
  let drawn = 0; const second = (ms = 1000) => { now += ms; for (const [f] of timers.splice(0)) f(); const all = asked.splice(0); drawn += all.length; for (const f of all) f(); };
  frame(); second(); assert.deepEqual([drawn, asked.length, timers.length], [1, 1, 0], 'as it comes');
  assert.equal(ask('still', 1), 'wait\nthe last picture is still being drawn'); assert.equal(document.adoptedStyleSheets[0].text, '*, *::before, *::after { animation-play-state: paused !important; }'); now += 60000; assert.equal(ask('still', 1), 'wait\nthe last picture is still being drawn', 'the card has not done with it: a minute is not an answer');
  card = 1; now += 500; assert.equal(ask('still', 1), 'wait\nit has to stay so'); second(600); assert.equal(drawn, 2, 'it had been asked for before'); assert.equal(ask('still', 1), 'wait\nit has to stay so', 'the second begins again'); second(1100); assert.equal(ask('still', 1), 'done');
  win.innerWidth = w = 874; win.innerHeight = h = 402; win.requestAnimationFrame(() => {}); for (let i = 0; i < 60; i++) second(); assert.deepEqual([drawn, asked.length, timers.length], [2, 0, 0], 'the phone takes a minute to turn, and nothing is drawn');
  assert.equal(ask('go', 2), 'wait\nno picture yet'); assert.equal(document.adoptedStyleSheets.length, 0); assert.equal(asked.length, 2, 'what was kept is asked for, once each'); second(); assert.equal(ask('go', 2), 'wait\nno picture yet'); second(); assert.equal(ask('go', 2), 'done'); assert.equal(timers[0][1], 900, 'then a picture a second');
  assert.equal(ask('still', 3), 'wait\nit has to stay so'); second(); assert.equal(asked.length, 0, 'not even that one'); ask('go', 4); assert.equal(asked.length, 1);
});

test('a page that draws by itself as soon as it has another shape: what it believed before is of before, and its first pictures count', () => {
  let now = 0, w = 402, h = 874; const canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ width: w, height: h }) }, gl = { fenceSync: () => null }, stage = { canvas, w, h, aspect: w / h, lost: false, fx: { fade: 1 }, r: { getContext: () => gl }, render() {} };
  const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document: { querySelector: () => null, getAnimations: () => [] }, innerWidth: w, innerHeight: h }; win.window = win; vm.createContext(win); vm.runInContext(script, win); win.gong = { stage, ui: { root: {} }, mode: 'fight', bout: {} };
  const ask = (step, n) => win.__oathPlay(step, { n, page: '', w, h, edges: [0, 0, 0, 0] }), draw = (sw, sh) => { Object.assign(stage, { w: sw, h: sh }); Object.assign(canvas, { width: sw * 2, height: sh * 2 }); stage.render({}, { aspect: sw / sh, matrixWorld: { elements: Array(16).fill(0) } }, (now += 1000) / 1000); };
  const turn = (to, step, n, own, still = true) => { ask('still', n); now += still ? 1100 : 500; assert.equal(/^done \w+$/.test(ask('still', n)), still); [w, h] = to; [win.innerWidth, win.innerHeight] = to; for (const [a, b] of own) draw(a, b); assert.equal(ask(step, n + 1), `wait\n${still ? 'it is right, and has to stay so' : 'no picture since it was turned'}`); for (let i = still ? 1 : 0; i < 3; i++) draw(w, h); return ask(step, n + 1).split(' | ')[1]; };
  const up = 'window 402 × 874, canvas 402 × 874, scene 402 × 874, camera 0.460', down = 'window 874 × 402, canvas 874 × 402, scene 874 × 402, camera 2.174';
  assert.equal(turn([874, 402], 'lying', 1, [[874, 402]]), `before: ${up}; after: ${down}; right 0 s after the phone, from the first picture`);
  assert.equal(turn([402, 874], 'standing', 3, [[402, 402], [402, 874]]), `before: ${down}; after: ${up}; right 0 s after the phone, with 1 pictures of another shape first: 402 × 402 seen as 1.000`, 'the width of now, and the height that comes a moment later');
  assert.equal(turn([874, 402], 'lying', 5, [[874, 402], [874, 402]], false), `before: ${up}; after: ${down}; right 3 s after the phone, from the first picture`, 'it did not manage to keep still, and the phone has been turned all the same');
});

test('what lies under the island and on the bar: of a word that is read, of a button where one touches it, and how much of each', () => {
  let w = 402, h = 874, now = 0, texts = [], buttons = [], keeps = [62, 0, 34, 0]; const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height }), el = (q, more) => ({ parentElement: null, closest: () => null, checkVisibility: () => true, getAttribute: () => null, words: [], className: 'knob', getBoundingClientRect: () => q, ...more });
  const word = (data, ...q) => ({ data, parentElement: el(box(...q)), q: box(...q) }), place = (words, q, label = null) => el(box(...q), { getAttribute: () => label, words: words.map((data) => ({ data })) });
  const canvas = { width: 804, height: 1748, getBoundingClientRect: () => box(0, 0, w, h) }, stage = { canvas, w, h, lost: false, fx: { fade: 1 }, render() {} }, document = { body: {}, querySelector: () => null, getAnimations: () => [], querySelectorAll: () => buttons, createTreeWalker: (e) => { const all = [...(e.words || texts)]; return { nextNode: () => all.shift() || null }; }, createRange: () => ({ selectNodeContents(t) { this.t = t; }, getClientRects() { return [this.t.q]; } }), documentElement: { style: { getPropertyValue: (k) => `${keeps[['--st', '--sr', '--sb', '--sl'].indexOf(k)]}px` } } };
  const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document, NodeFilter: { SHOW_TEXT: 4 }, getComputedStyle: () => ({ overflow: 'visible' }), innerWidth: w, innerHeight: h }; win.window = win; vm.createContext(win); vm.runInContext(script, win); win.gong = { stage, ui: { root: {} }, mode: 'fight', bout: {} };
  let n = 0; const draw = () => stage.render({}, { aspect: w / h, matrixWorld: { elements: Array(16).fill(0) } }, (now += 1000) / 1000), edges = (asks) => { const ask = () => win.__oathPlay('edges', { n, page: '', w, h, edges: asks }); n++; ask(); draw(); ask(); draw(); return ask().split('\n').slice(1); };
  // The clock of the fight, just below the island of an iPhone 17 Pro, and the place around it where one touches the pause, that begins at the edge of the glass; a word on the line at the bottom, and one beside it.
  texts = [word('1:42', 170, 66, 62, 24), word('ROUND 1', 170, 850, 60, 14), word('OATH', 20, 850, 60, 14)]; buttons = [place([], [139, 0, 124, 128], 'Pausa')];
  assert.deepEqual(edges([62, 0, 34, 0]), ['fight standing, edges | the phone asks 62 above, 34 below; the page keeps 62 above, 34 below', 'fight standing, under the island | no word, but where one touches «Pausa» (31% of it)', 'fight standing, on the bar below | «ROUND 1» (21% of it); beside it: «OATH» (100% of it)']);
  texts[0].q = box(170, 40, 62, 22); assert.equal(edges([62, 0, 34, 0])[1], 'fight standing, under the island | «1:42» (50% of it), where one touches «Pausa» (31% of it)', 'the words first'); keeps = [59, 0, 34, 0]; assert.deepEqual(edges([62, 0, 34, 0]), ['the phone asks 62 above, 34 below and the page keeps 59 above, 34 below'], 'and here it waits');
  // Lying down it is at one end or at the other, as one turns the phone.
  [w, h] = [874, 402]; Object.assign(stage, { w, h }); Object.assign(canvas, { width: 1748, height: 804 }); Object.assign(win, { innerWidth: w, innerHeight: h }); texts = []; keeps = [0, 62, 21, 62]; buttons = [place([' ', 'Allenamento', '6'], [40, 200, 110, 40]), place(['Negozio'], [780, 200, 70, 40])];
  assert.deepEqual(edges([0, 62, 21, 62]), ['fight lying, edges | the phone asks 62 at the right, 21 below, 62 at the left; the page keeps 62 at the right, 21 below, 62 at the left', 'fight lying, under the island | no word, but where one touches «Allenamento» at the left (10% of it), where one touches «Negozio» at the right (39% of it)', 'fight lying, on the bar below | nothing; beside it: nothing']);
});

const YML = new URL('../../../.github/workflows/oath-ios.yml', import.meta.url);
test('a push asks for the three machines that are free, and never for one that is paid for', { skip: !fs.existsSync(YML) }, () => {
  const y = fs.readFileSync(YML, 'utf8'), free = ['macos-26-intel', 'macos-26', 'macos-15'];
  assert.deepEqual(JSON.parse(/\|\| '(\[[^\]]+\])'\) \}\}/.exec(y)[1]), free); assert.ok(y.includes(`options: [${free.join(', ')}]`)); assert.deepEqual([...y.matchAll(/runs-on: (.+)/g)].map((m) => m[1]), ['${{ matrix.mac }}', 'ubuntu-latest'], 'the last one only puts the photographs in a draft'); assert.ok(!/macos-[\w.-]*large/.test(y));
});

/** The jobs of the Mac, cut into steps: { app: what comes before them too, all: the text of each, limit: its minutes, at: where the one is that is called so }. */
const workflow = () => { const app = fs.readFileSync(YML, 'utf8').split('\n  pictures:\n')[0], all = app.split(/\n      - (?=name:|uses:)/).slice(1); return { app, all, limit: (t) => +(/^ +timeout-minutes: (\d+)/m.exec(t)?.[1] || 0), at: (name) => { const i = all.findIndex((t) => t.startsWith(`name: ${name}`)); assert.ok(i >= 0, name); return i; } }; };

test('on the Mac each step has a limit of its own, and all together they stay under the one of the job', { skip: !fs.existsSync(YML) }, () => {
  const { app, all, limit, at } = workflow(), whole = +/^    timeout-minutes: (\d+)/m.exec(app)[1]; for (const t of all) assert.ok(limit(t) > 0, `no timeout-minutes for «${t.split('\n')[0]}»`);
  assert.ok(whole <= 360, 'six hours is the most that a job may last'); const sum = all.reduce((n, t) => n + limit(t), 0); assert.ok(sum + 5 <= whole, `${sum} minutes of ${whole}: a step that hangs would take the time of the last ones, that bring the pictures home`);
  for (const t of all.slice(at('Pictures and summary'))) assert.match(t, /\n +if: \$\{\{ always\(\) \}\}\n/, 'whatever happens'); assert.equal(all.length - at('Pictures and summary'), 2);
  const last = all[at('Pictures and summary')], order = ['outside.sh off', '::notice title=How long the tests from outside took', '::notice title=The pretended iPhone is turned', 'xcresulttool'].map((w) => last.indexOf(w)); assert.ok(order.every((n, i) => n > (order[i - 1] ?? 0)), `${order}: first nothing draws any more, then what is ready goes out, and then the results of xcodebuild are opened, that take their time`);
});

test('a step that fails says why by itself, before it ends: of a Mac that is taken away nothing is left, neither its log nor its notes', { skip: !fs.existsSync(YML) }, () => {
  const { app, all, at } = workflow(), logs = all.flatMap((t) => t.split('\n')).map((l) => ({ l, name: /\btee "[^"]*\/([\w-]+)\.log"/.exec(l)?.[1] })).filter((x) => x.name); assert.deepEqual(logs.map((x) => x.name), ['packages', 'build', 'unit', 'shop', 'made-up', 'bare']);
  for (const { l, name } of logs) assert.ok(l.endsWith(` || bash ios/ci/notes.sh ${name}`), l); assert.ok(OUTSIDE.includes('[ $bad = 0 ] || bash ios/ci/notes.sh "$part"\nclose\n'), 'and before it closes the app, that may take minutes'); assert.match(all[at('With made-up ids')], /\n +trap 'echo "::error title=[^\n]*\$BASH_COMMAND"' ERR[^\n]*\n +xcrun simctl bootstatus /, 'nor a simulator that does not take it');
  const later = /for log in ([^;]+); do bash ios\/ci\/notes\.sh "\$log" later \|\| true; done/.exec(all[at('What went wrong')])[1].split(' '); assert.deepEqual([...new Set([...logs.map((x) => x.name), 'back', 'open', 'turn', 'play'])].sort(), [...later].sort());
  const notes = (text, ...asked) => { const home = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-why-')); try { fs.mkdirSync(path.join(home, 'out')); if (text !== null) fs.writeFileSync(path.join(home, 'out/unit.log'), text);
    return asked.map((a) => { const r = spawnSync('bash', ['ios/ci/notes.sh', 'unit', ...a], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', env: { PATH: process.env.PATH, RUNNER_TEMP: home, GITHUB_WORKSPACE: '/w/Gong' } }); assert.equal(r.status, 1, r.stderr); return r.stdout; }).concat(fs.existsSync(path.join(home, 'out/unit-why.txt')) ? fs.readFileSync(path.join(home, 'out/unit-why.txt'), 'utf8') : 'nothing kept'); } finally { fs.rmSync(home, { recursive: true, force: true }); } };
  const told = '::error file=ios/A.swift,line=7,col=3,title=unit::no such thing\n::error file=ios/B.swift,line=9,title=unit::-[X y] : it is 3, not 4\n::error title=unit::no profile\n';
  assert.deepEqual(notes("/w/Gong/ios/A.swift:7:3: error: no such thing\nwarning: x\n/w/Gong/ios/B.swift:9: error: -[X y] : it is 3, not 4\nxcodebuild: error: no profile\n/w/Gong/ios/A.swift:7:3: error: no such thing\n", [], ['later']), [told, '', told], 'once, and it is kept beside the photographs');
  assert.deepEqual(notes('one\n\ntwo, 50%\n', ['later'], []), ['', '::error title=unit::It has failed, and no line of its log says why. The last ones: one%0Atwo, 50%25%0A\n', '::error title=unit::It has failed, and no line of its log says why. The last ones: one%0Atwo, 50%25%0A\n'], 'the one that has gone well has nothing to say'); assert.deepEqual(notes(null, ['later']), ['', 'nothing kept']);
  assert.equal(notes(Array.from({ length: 40 }, (_, i) => `error: ${i}\n`).join(''), [])[0].split('\n').length - 1, 9, 'GitHub keeps ten for each step, and one is its own');
  // And the photographs do not wait for the long steps that come after.
  const half = all[at('The photographs so far')], whole = all.at(-1), name = (t) => /\n +name: (oath-ios-\S.*)/.exec(t)[1], what = (t) => /\n +path: \|\n((?: {12}.+\n)+)/.exec(t)[1]; assert.ok(at('The pretended iPhone plays') < at('The photographs so far') && at('The photographs so far') < at('With made-up ids')); assert.equal(name(half), `${name(whole)}-halfway`, 'another name: one of the same would first throw the other away'); assert.equal(what(half), what(whole)); assert.ok(what(half).includes('/out/pictures\n') && what(half).includes('/out/*.txt\n')); assert.match(half, /continue-on-error: true/);
  assert.match(all[at('The pretended iPhone plays')], /outside\.sh play \S+ \d+ \|\| bad=\$\?\n +bash ios\/ci\/outside\.sh off \|\| true [^\n]*\n +exit \$\{bad:-0\}\n/, 'the simulators are off when they leave, and a test that has failed is still a step that has failed');
  const draft = fs.readFileSync(YML, 'utf8').split('\n  pictures:\n')[1]; assert.ok(draft.includes('pattern: oath-ios-*') && draft.includes('for half in shots/*-halfway; do if [ -d "${half%-halfway}" ]; then rm -rf "$half"; fi; done'), 'both are taken, and the first is needed only where the other has not come');
});

test('each test from outside is run by itself, with minutes of its own, and what it leaves is taken home', { skip: !fs.existsSync(YML) }, () => {
  const { app, all, limit, at } = workflow(), calls = all.flatMap((t, i) => [...t.matchAll(/\boutside\.sh (\w+) (\w+)\/(\w+) (\d+)(?: \|\| bad=\$\?)?$/gm)].map(([, part, group, name, minutes]) => ({ i, part, name: `${group}/${name}`, minutes: +minutes, limit: limit(t), t })));
  const tests = files('UltimoGongUITests').flatMap((f) => [...read(`UltimoGongUITests/${f}`).matchAll(/^    func (test\w+)\(\)/gm)].map((m) => `${f.replace('.swift', '')}/${m[1]}`)); assert.deepEqual(calls.map((c) => c.name).sort(), tests.sort(), 'each of them once'); assert.ok(!/only-testing:UltimoGongUITests/.test(app), 'and in no other way');
  for (const c of calls) { assert.ok(c.minutes >= 38 && c.limit >= c.minutes + 2, c.name); assert.match(c.t, /if: \$\{\{ !cancelled\(\) && steps\.build\.outcome == 'success' \}\}/, 'the one before may have failed'); } assert.deepEqual(['turn', 'play'].map((p) => { const { i } = calls.find((c) => c.part === p); return at('What the app wrote') < i && i < at('With made-up ids'); }), [true, true]);
  const sum = all[at('Pictures and summary')], parts = calls.map((c) => c.part); assert.ok(sum.includes(`{${parts.join(',')}}{-first,}`), 'the parts, and the ones that were done twice'); assert.match(all[at('What went wrong')], new RegExp(`for log in [^;]*\\b${parts.join(' ')} [^;]*; do`), 'and here only what has failed in the end'); assert.ok(sum.includes(`/pictures/{${parts.join(',')}}/played.txt`));
  // What passes from one to the other by name: a letter of difference would be found out only on the Mac.
  for (const w of ['OATH_SHOTS', 'OATH_MINUTES']) { assert.ok(OUTSIDE.includes(`TEST_RUNNER_${w}=`), w); assert.ok(PLAY.includes(`given["${w}"]`), w); } assert.ok(OUTSIDE.includes('/*.ask') && PLAY.includes('.ask")')); assert.ok(OUTSIDE.includes('"${ask%.ask}.png"') && PLAY.includes('.png")')); for (const t of [OUTSIDE, PLAY]) assert.ok(t.includes('played.txt')); assert.ok(OUTSIDE.includes('[oath:play]') && REHEARSAL.includes('Logger(subsystem: "oath", category: "play")'));
  for (const w of [', first the page keeps still', ': the phone after ', ' after \\(']) assert.ok(PLAY.includes(w), w); assert.ok(sum.includes('first the page keeps still: .* s$') && sum.includes(': the phone after ([0-9]+) s$') && sum.includes(': (hello|here|done\\.[a-z]+) after ([0-9]+) s'));
  for (const w of ['edges', 'under the island', 'on the bar below']) { assert.ok(sum.includes(w), w); assert.ok(script.includes(`, ${w} | `), w); }
  const shots = Object.fromEntries(files('UltimoGongUITests').map((f) => [f.replace('.swift', ''), [...read(`UltimoGongUITests/${f}`).matchAll(/\b(?:picture\(|title: )"([^"\\]+)"\)/g)].map((m) => m[1])])); assert.deepEqual([shots.OpeningTests.length, shots.PlayTests.length], [6, 12]); for (const all of Object.values(shots)) assert.equal(new Set(all).size, all.length);
  assert.deepEqual(Object.values(shots).flat().filter((n) => n.includes('orizzontale')).length, 3); assert.ok(sum.includes('/*{orizzontale,mai-lying}*.png'), 'the ones that are to be turned'); assert.ok(PLAY.includes('picture("mai-\\(word.components(separatedBy: ".").last'), 'and that is what the last one is called');
  assert.match(PLAY, /if heard\("done\.\\\(way\)", [^\n]+\{ tell\(way\) \}\) \{ return true \}\n +if Date\(\) < end \{ XCUIDevice\.shared\.orientation = /); assert.equal(PLAY.match(/XCUIDevice/g).length, 1, 'to turn the whole phone XCTest has waited for half an hour, and there nobody can interrupt it: only where the window has not turned by itself');
  const launched = [...PLAY.matchAll(/app\.launch\(\) \}\n(?: +continueAfterFailure = true[^\n]*\n)? +(\S[^\n]*)/g)].map((m) => m[1]); assert.equal(PLAY.match(/app\.launch\(\)/g).length, 2); assert.equal(launched.length, 2); for (const next of launched) assert.match(next, /^(if )?step\("title", /, 'the hello comes before the first picture: nothing is asked of the phone until the title is there');
  const played = PLAY.slice(PLAY.indexOf('private func play() {'), PLAY.indexOf('private func opened(title')), over = played.match(/\bturn\("[^)\n]+\)/g); assert.equal(over.length, 2); for (const one of over) assert.match(one, /, afterwards: true\)$/, 'and never where another stop comes after it: all that follows would be lost');
  const both = [...PLAY.matchAll(/^ +(.*)\bturn\("(\w+)", "[^"]+", by: [^)\n]+\)(.*)$/gm)]; assert.equal(both.length, 4); for (const [, before, how, after] of both) assert.ok(before === 'if ' && new RegExp(`^ \\{ picture\\("[^"]*-${{ lying: 'orizzontale', standing: 'verticale' }[how]}"\\) \\}$`).test(after), `${how}: the photograph with that name only of a phone that has turned`);
});

/** outside.sh on a Mac that is not there. tries: what each call of xcodebuild does, «ok», «early» (it fails before any word), «fails» (after one), «hangs»; stays: how many times our app does not close when it is asked to; deaf: the simulators do not switch off. The clock of the script runs two hundred times as fast. */
const pretended = ({ tries = '', stays = 0, deaf = false, minutes = 41, call = ['open', 'OpeningTests/testOpens', String(minutes)] }) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-mac-')), bin = path.join(home, 'bin'), out = path.join(home, 'out'), there = (f) => fs.existsSync(path.join(out, f)), text = (f) => (there(f) ? fs.readFileSync(path.join(out, f), 'utf8') : '');
  try {
    fs.mkdirSync(bin); const tool = (name, does) => fs.writeFileSync(path.join(bin, name), `#!/bin/bash\n${does}\n`, { mode: 0o755 }); fs.writeFileSync(path.join(home, 'clock'), 'sleep() { SECONDS=$((SECONDS + ${1%.*})); /bin/sleep 0.005; }\n'); // not «command sleep»: in the bash of a Mac it takes the place of the loop that asks for it, if that runs behind
    tool('xcbeautify', 'cat'); tool('pgrep', '[ -e "$MAC/open" ]'); tool('pkill', 'case "$*" in *CoreSimulator*) echo "all by force" ;; *) echo "by force" ;; esac >> "$MAC/asked"; rm -f "$MAC/open"'); tool('ps', "printf '%s\\n' ' 210.3 /a b/com.apple.WebKit.GPU' '  12.0 SpringBoard'"); tool('sysctl', 'echo "total = 2048.00M  used = 512.25M  free = 1535.75M  (encrypted)"');
    tool('xcrun', `case "$*" in 'simctl shutdown '*) if [ -e "$MAC/deaf" ]; then trap '' INT TERM; while :; do command sleep 0.02; done; fi ;; esac
case "$*" in
  'simctl terminate PHONE '*) echo close >> "$MAC/asked"; n=$(cat "$MAC/stays"); if [ "$n" -gt 0 ]; then echo $((n - 1)) > "$MAC/stays"; else rm -f "$MAC/open"; fi ;;
  'simctl shutdown PHONE') echo off >> "$MAC/asked"; rm -f "$MAC/open" ;; 'simctl shutdown all') echo 'all off' >> "$MAC/asked" ;; 'simctl bootstatus PHONE -b') echo on >> "$MAC/asked" ;; 'simctl io PHONE screenshot '*) echo png > "$5" ;; 'simctl spawn PHONE log show '*) ;;
  *) echo "what is this? $*" >> "$MAC/asked" ;; esac`);
    tool('xcodebuild', `if [ "$1" = -help ]; then printf '%s\\n' '-maximum-test-execution-time-allowance SECONDS' '-collect-test-diagnostics on-failure|never'; exit; fi
echo "test, $(ls "$MAC" | grep -c '^open$') open, $TEST_RUNNER_OATH_MINUTES minutes" >> "$MAC/asked"; echo "$*" >> "$MAC/words"; touch "$MAC/open"; while [ "$1" != -resultBundlePath ]; do shift; done; mkdir "$2" || exit 64; read -r now later <<< "$(cat "$MAC/tries")"; echo "$later" > "$MAC/tries"
if [ "$now" = early ]; then echo '/a/b.swift:7: error: -[A b] : Failed to terminate it.prova:34375'; exit 65; fi; echo 'opened: hello after 36 s'
touch "$TEST_RUNNER_OATH_SHOTS/1-aperto.ask"; while [ -e "$TEST_RUNNER_OATH_SHOTS/1-aperto.ask" ]; do command sleep 0.005; done; echo 'title | there' > "$TEST_RUNNER_OATH_SHOTS/played.txt"
if [ "$now" = fails ]; then echo '/a/b.swift:9: error: -[A b] : Failed to launch com.apple.Preferences'; exit 65; fi
if [ "$now" = hangs ]; then echo '    t =    48.15s Setting device orientation'; trap '' INT TERM; while :; do command sleep 0.02; done; fi`);
    fs.writeFileSync(path.join(home, 'tries'), tries); fs.writeFileSync(path.join(home, 'stays'), String(stays)); if (deaf) fs.writeFileSync(path.join(home, 'deaf'), ''); for (const f of ['open', 'words']) fs.writeFileSync(path.join(home, f), '');
    const r = spawnSync('bash', ['ios/ci/outside.sh', ...call], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 60000, env: { PATH: `${bin}:${process.env.PATH}`, HOME: home, MAC: home, RUNNER_TEMP: home, PHONE: 'PHONE', PROJECT: '-project x -scheme y', BASH_ENV: path.join(home, 'clock') } });
    return { code: r.status, says: r.stdout + r.stderr, asked: fs.readFileSync(path.join(home, 'asked'), 'utf8').trim().split('\n').map((l) => l.replace(/\d+ minutes$/, (n) => (parseInt(n) >= 12 ? 'enough' : n))), words: fs.readFileSync(path.join(home, 'words'), 'utf8').trim().split('\n'), shot: text('pictures/open/1-aperto.png'), lines: text('pictures/open/played.txt'), first: text('open-first.log'), log: text('open.log'), results: ['open', 'open-first'].filter((f) => there(`${f}.xcresult`)) };
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
};

test('on a pretended Mac: when a test begins the simulator has just been switched on and nothing of ours is open, only one that failed before any word is done twice, and one that hangs is stopped', () => {
  const ok = pretended({ tries: 'ok' }); assert.deepEqual([ok.code, ok.asked, ok.shot, ok.lines, ok.results], [0, ['close', 'off', 'on', 'test, 0 open, enough', 'close'], 'png\n', 'title | there\n', ['open']]); assert.doesNotMatch(ok.says, /::/);
  assert.match(ok.words[0], /^test-without-building -project x -scheme y -destination id=PHONE .*-only-testing:UltimoGongUITests\/OpeningTests\/testOpens -resultBundlePath \S+\/out\/open\.xcresult -test-timeouts-enabled YES -default-test-execution-time-allowance (\d+) -maximum-test-execution-time-allowance \1 -collect-test-diagnostics never$/);
  const stays = pretended({ tries: 'ok', stays: 1 }); assert.deepEqual([stays.code, stays.asked.slice(0, 5)], [0, ['close', 'by force', 'off', 'on', 'test, 0 open, enough']]);
  const early = pretended({ tries: 'early ok' }); assert.deepEqual([early.code, early.asked, early.results], [0, ['close', 'off', 'on', 'test, 0 open, enough', 'close', 'off', 'on', 'test, 0 open, enough', 'close'], ['open', 'open-first']]); assert.match(early.says, /^::warning title=OpeningTests\/testOpens has been done twice::.*: Failed to terminate it\.prova:34375%0A$/m); assert.match(early.first, /Failed to terminate/); assert.match(early.log, /hello after/);
  assert.deepEqual(['early early', 'fails ok'].map((tries) => { const r = pretended({ tries }); return [r.code, r.words.length, /done twice/.test(r.says)]; }), [[65, 2, true], [65, 1, false]], 'twice, and never a third time; once the app has spoken it is of the app that the test speaks'); assert.match(pretended({ tries: 'fails' }).says, /^::error file=a\/b\.swift,line=9,title=open::-\[A b\] : Failed to launch com\.apple\.Preferences$/m, 'and it says it at once');
  const hangs = pretended({ tries: 'hangs', minutes: 6 }); assert.deepEqual([hangs.code, hangs.words.length, hangs.shot, hangs.lines], [124, 1, 'png\n', 'title | there\n'], 'what it had done until then is there'); assert.match(hangs.says, /^::error title=OpeningTests\/testOpens::It did not end within its minutes and was stopped\. The last thing that it was doing: t = +48\.15s Setting device orientation%0AWho was using the processor: \d\d:\d\d:\d\d swap 512\.25M, \d+ GB free, com\.apple\.WebKit\.GPU 210\.3%25, SpringBoard 12\.0%25%0A$/m);
  const off = pretended({ call: ['off'] }); assert.deepEqual([off.code, off.asked, off.words], [0, ['all off'], ['']], 'and when nobody needs them any more');
  assert.deepEqual([{ call: ['off'], deaf: true }, { tries: 'ok', deaf: true }].map((w) => { const r = pretended(w); return [r.code, r.asked]; }), [[0, ['all by force']], [0, ['close', 'all by force', 'on', 'test, 0 open, enough', 'close']]], 'a simulator that does not hear is not waited for');
  const crowd = new RegExp(/pkill -KILL -f '([^']+)'/.exec(OUTSIDE)[1]), id = '/Users/runner/Library/Developer/CoreSimulator/Devices/5A3C/data'; // what its programs are called on a Mac, and those that must stay
  for (const p of [`launchd_sim ${id}/var/run/launchd_bootstrap.plist`, '/Library/Developer/CoreSimulator/Volumes/iOS_23F77/Library/Developer/CoreSimulator/Profiles/Runtimes/iOS 26.5.simruntime/Contents/Resources/RuntimeRoot/System/Library/CoreServices/SpringBoard.app/SpringBoard', `${id}/Containers/Bundle/Application/7B/UltimoGong.app/UltimoGong`]) assert.match(p, crowd);
  for (const p of ['/Applications/Xcode_26.6.app/Contents/Developer/usr/bin/xcodebuild build -project ios/UltimoGong.xcodeproj -destination id=5A3C', '/Library/Developer/PrivateFrameworks/CoreSimulator.framework/Versions/A/XPCServices/com.apple.CoreSimulator.CoreSimulatorService.xpc/Contents/MacOS/com.apple.CoreSimulator.CoreSimulatorService', '/Users/runner/runners/2.330.0/bin/Runner.Worker spawnclient', '/bin/bash -e /Users/runner/work/_temp/1.sh']) assert.doesNotMatch(p, crowd);
});

test('the till of the tests is the one of the server', () => {
  const M = CONFIG.market, all = products(); assert.equal(fs.readFileSync(FILE, 'utf8'), made(), 'node tools/make_storekit.mjs');
  assert.equal(new Set(all.map((p) => p.product)).size, all.length); const eur = Object.fromEntries(all.map((p) => [p.id, p.eur]));
  assert.equal(eur.noads, M.noads.eur); assert.equal(eur.k_complete, M.prices.k_complete.eur); for (const p of [...M.gems, ...M.coins]) assert.equal(eur[p.id], p.eur, p.id);
  for (const p of all) { assert.ok(p.eur > 0, p.id); assert.match(p.id, /^[a-z][a-z0-9_]{0,59}$/); assert.ok(p.name.length >= 2 && p.name.length <= 30, p.name); assert.ok(p.say.length >= 10 && p.say.length <= 45, p.say); assert.equal(p.once, !/^(gems|coins)_/.test(p.id)); }
});

test('in the apps there is no blood until somebody asks for it, and whoever has chosen keeps his choice', () => {
  const at = (raw) => { let kept = raw; return new Career({ read: () => kept, write: (s) => { kept = s; } }); }, was = globalThis.__oathHost;
  try {
    delete globalThis.__oathHost; assert.equal(at(null).s.set.blood, true);
    const plain = at(null).s.set; assert.match(code, /static let defaults = \["blood": false\]/); assert.ok(code.includes('"defaults": Self.defaults')); globalThis.__oathHost = { v: 1, platform: 'ios', defaults: { blood: false } }; assert.deepEqual(at(null).s.set, { ...plain, blood: false });
    const old = structuredClone(at(null).s); old.set.blood = true; assert.equal(at(old).s.set.blood, true); delete old.set.blood; assert.equal(at(old).s.set.blood, false, 'a save from before that option');
    for (const defaults of [undefined, null, 'x', { blood: 'no', music: 99, nothing: 1, aid: NaN }]) { globalThis.__oathHost = { v: 1, platform: 'ios', ...(defaults !== undefined && { defaults }) }; const s = at(null).s.set; assert.equal(s.blood, true); assert.ok(s.music <= 2 && s.aid === plain.aid); assert.deepEqual(Object.keys(s), Object.keys(plain), 'only what is there already, and in the same form'); }
  } finally { if (was === undefined) delete globalThis.__oathHost; else globalThis.__oathHost = was; }
});
