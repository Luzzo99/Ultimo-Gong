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
import { KEY } from '../web/src/falls.js';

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
  const told = fs.readFileSync(new URL('../docs/PONTE.md', import.meta.url), 'utf8').split('\n## 6. ')[1]; for (const s of steps) assert.ok(told.includes(`\`${s}\``), `${s}: docs/PONTE.md does not say what it is`);
  assert.match(REHEARSAL, /static let ears: Void = \{\n +for step in steps \{\n +CFNotificationCenterAddObserver\(/, 'one ear for each word, however many times the window is made'); assert.equal(REHEARSAL.match(/AddObserver\(/g).length, 1);
  const own = script.slice(script.indexOf('const steps = {'), script.indexOf('const HALLS')), turns = [...REHEARSAL.matchAll(/"(\w+)": \.(landscapeRight|portrait)\b/g)].map((m) => m.slice(1)); assert.deepEqual(turns, [['lay', 'landscapeRight'], ['stand', 'portrait']]); for (const s of steps) assert.equal(new RegExp(`\\b${s}: (\\(|turned)`).test(own), !turns.some(([t]) => t === s), `${s}: of the page, or of the window`);
  const web = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), src = fs.readdirSync(new URL('../web/src/', import.meta.url)).map((f) => web(`src/${f}`)).join('\n'), has = (text, ...words) => { for (const w of words) assert.ok(w instanceof RegExp ? w.test(text) : text.includes(w), String(w)); };
  has(web('index.html'), 'id="ui"', 'id="veil"', 'id="play"'); has(src, 'data-page="home"', 'data-page="career"', 'data-page="shop"', 'class="modal prv"', '`say:${', "'child'", 'class="sheet stop"', /btn\('resume'/, 'class="knob', "'gone'", "'--st'", "id: 'metronomo'", 'get asks()');
  has(web('src/main.js'), 'window.gong = ', ...['enter', 'fight', 'resize'].map((w) => new RegExp(`^  (async )?${w}\\(`, 'm')), ...['ready', 'mode', 'paused', 'bout', 'faults', 'ui', 'stage'].map((w) => new RegExp(`\\bthis\\.${w}\\b`))); has(web('src/app-ring.js'), 'this.career.s.fight = {'); has(web('src/stage.js'), /^  render\(/m, ...['w', 'h', 'lost', 'canvas'].map((w) => new RegExp(`\\bthis\\.${w}\\b`)));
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

test('back from another app: the page of before, or the one that has been opened in its place, once it is at its title and draws; and which of the two is written', () => {
  const born = () => {
    let now = 0; const there = new Set(), w = 402, h = 874, canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ width: w, height: h }) }, stage = { canvas, w, h, lost: false, fx: { fade: 1 }, r: { getContext: () => ({ fenceSync: () => null }) }, render() {} }, gong = { stage, ui: { root: { firstElementChild: null } }, mode: 'boot' };
    const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document: { querySelector: (q) => (there.has(q) ? {} : null), getAnimations: () => [] }, innerWidth: w, innerHeight: h }; win.window = win; vm.createContext(win); vm.runInContext(script, win);
    return { win, gong, there, ask: (step, n, page, stopped = 0) => win.__oathPlay(step, { n, page, stopped, w, h, edges: [0, 0, 0, 0] }), draw: () => stage.render({}, { aspect: w / h, matrixWorld: { elements: Array(16).fill(0) } }, (now += 1000) / 1000), rest: (sec) => { now += sec * 1000; } };
  };
  const old = born(); old.win.gong = old.gong; Object.assign(old.gong, { ready: true, mode: 'title' }); old.there.add('#veil.off'); old.ask('title', 1, ''); for (let i = 0; i < 3; i++) { old.draw(); old.ask('title', 1, ''); } const id = /^done (\w+)\n/.exec(old.ask('title', 1, ''))[1];
  const stays = (sec) => `wait\nthe page is the one of before, and has to stay: ${sec} s of 15`; assert.equal(old.ask('back', 2, id), stays(0)); for (let i = 0; i < 14; i++) old.draw(); assert.equal(old.ask('back', 2, id), stays(14), 'once it had said that it was there, and within three seconds it began again'); old.draw(); assert.equal(old.ask('back', 2, id), `done ${id}\nanother app in front, and back | the page is the one of before`);
  assert.equal(old.ask('back', 3, id), stays(0)); old.rest(20); assert.equal(old.ask('back', 3, id), 'wait\nno picture yet', 'it is there, and does not draw');
  for (const [stopped, why] of [[1, 'the phone had stopped it'], [0, 'it has done it by itself, as when its graphics are taken away']]) {
    const next = born(), ask = () => next.ask('back', 3, id, stopped); assert.equal(ask(), 'wait\nthe page is still being read: 0 s after it began'); next.win.gong = next.gong; assert.equal(ask(), 'wait\nthe page has started again, and the game is still being put together: 0 s after it began'); for (let i = 0; i < 40; i++) next.draw();
    Object.assign(next.gong, { ready: true, mode: 'title' }); assert.equal(ask(), 'wait\nthe page has started again, and the first card is still there', 'pictures there are, and nobody could see them yet'); next.there.add('#veil.off'); next.gong.stage.fx.fade = 0.3;
    for (const said of ['0 pictures since it is there', '1 pictures since it is there', 'the camera is still on its way', 'the camera is still on its way']) { assert.deepEqual([ask(), next.win.__oathCalm], [`wait\n${said}`, false], 'its words are there and its scene is dark: it is photographed when it is lit, and until then it draws as fast as it can'); next.draw(); }
    next.gong.stage.fx.fade = 1; next.draw(); const [done, line] = ask().split('\n'); assert.match(done, /^done \w+$/); assert.notEqual(done, `done ${id}`); assert.equal(line, `another app in front, and back | the page has started again: ${why}; the title is there 45 s after`);
    for (const step of ['go', 'title', 'fight', 'edges']) assert.equal(next.ask(step, 4, id, stopped), 'wait\nthe page has started again', `${step}: what was going on is not there any more, and one has to know`); assert.equal(next.ask('go', 5, done.slice(5)), 'wait\nno picture yet'); // and from «back» onwards it is the page
    const fight = () => next.ask('pause', 9, id, stopped); next.gong.career = { s: { fight: null } }; assert.equal(fight(), 'wait\nthe page has started again, and the fight that was going on is lost', 'whoever was playing it would find nothing to go on with'); next.gong.career.s.fight = {};
    for (const said of ['no picture yet', 'no picture yet', '0 pictures since it is there', '1 pictures since it is there']) { assert.equal(fight(), `wait\n${said}`); next.draw(); } assert.equal(fight(), `${done}\n${line.replace('45', '49')}, and the fight that was going on has been put aside`);
    for (const [n, page, more] of [[6, id, '\nwhile nobody was waiting for it | the page has started again'], [7, done.slice(5), '']]) { assert.equal(next.ask('still', n, page), 'wait\nit has to stay so'); next.rest(1.1); assert.equal(next.ask('still', n, page), done + more, 'for a photograph any page will do, and one has to know which it was'); assert.equal(next.ask('faults', n + 2, page), `${done}\nfaults that the page has kept | none${more}`); }
  }
  assert.match(REHEARSAL, /if page\.isEmpty \|\| step == "back" \|\| step == "pause" \|\| step == "fallen" \{\n +page = String\(answer\[0\]\.dropFirst\(5\)\)\n +stopped = 0\n/); const view = read('UltimoGong/GameViewController.swift');
  assert.match(view, /func webViewWebContentProcessDidTerminate\([^\n]*\n(?:(?![^\n]*\breturn\b)[^\n]*\n)* +#if DEBUG\n +rehearsal\?\.stopped \+= 1\n +#endif\n/, 'each time is counted, before anything goes back'); assert.match(view, /said\("hello"\)\n +pageIsHere\(\)\n/, 'the hello of the one that has taken its place says that it is here too');
});

test('back from another app in the middle of a fight: it is stopped on its page, its clock stands, and fifteen seconds later it is still so', () => {
  let now = 1000, sheet = true; const beats = [], match = { phase: 'fight', round: 1, roundTime: 60, time: 57 }, w = 402, h = 874, canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ width: w, height: h }) }, stage = { canvas, w, h, lost: false, fx: { fade: 1 }, r: { getContext: () => ({ isContextLost: () => false }) }, render() {} };
  const root = { firstElementChild: { dataset: { page: 'home' } }, querySelector: (q) => (sheet && q === '.sheet.stop [data-a="resume"]' ? {} : null) }, gong = { stage, ui: { root }, mode: 'menu', fight: () => Object.assign(gong, { mode: 'fight', bout: { match } }) }, win = { gong, performance: { now: () => now }, requestAnimationFrame: (f) => beats.push(f), clearInterval() {}, document: { querySelector: () => null, getAnimations: () => [] }, innerWidth: w, innerHeight: h };
  win.window = win; vm.createContext(win); vm.runInContext(script, win); const ask = (step, n) => win.__oathPlay(step, { n, page: '', w, h, edges: [0, 0, 0, 0] }).replace(/^done \w+/, 'done'), says = (why) => assert.equal(ask('pause', 2), `wait\n${why}`), stays = (sec) => says(`the fight is stopped, and has to stay so: ${sec} s of 15`), rest = (sec, beat = true) => { for (; sec > 0; sec--) { now += 1000; if (beat) for (const f of beats.splice(0)) f(); } };
  ask('fight', 1); for (let i = 0; i < 3; i++) { ask('fight', 1); stage.render({}, { aspect: w / h, matrixWorld: { elements: Array(16).fill(0) } }, ++now); } assert.match(ask('fight', 1), /^done\nfight \| there after /);
  says('the fight has not stopped'); gong.paused = true; sheet = false; says('the fight has not stopped'); sheet = true; stays(0); match.time = 56; says('the clock of the round goes on'); stays(0); rest(14); stays(14); // it was enough that it was so for a second and a half: a page whose graphics have been taken away goes away after three
  stage.lost = true; says('the graphics have been taken away'); stage.lost = false; stays(0); rest(15, false); says('the fight is stopped, and its page does not move'); rest(3); assert.equal(ask('pause', 2), 'done\nanother app in front, and back | the fight is stopped on its page, 4 s into it, and the page is the one of before'); gong.bout = { match }; says('the fight of before is not there any more');
});

test('the graphics taken away in the middle of a fight: from somebody who is touching the glass, and only once; then another page, lit, with the fight put aside, and what the main page says of it', () => {
  const born = (store = {}) => {
    let now = 0, lost = 0; const heard = [], there = new Set(), w = 402, h = 874, canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) }, play = { getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }), dispatchEvent: (e) => heard.push(e.type) };
    const stage = { canvas, w, h, lost: false, fx: { fade: 1 }, r: { getContext: () => ({ fenceSync: () => null, isContextLost: () => stage.lost, getExtension: (name) => (name === 'WEBGL_lose_context' ? { loseContext: () => { lost++; } } : null) }) }, render() {} }, root = { firstElementChild: null, querySelector: () => null }, gong = { stage, ui: { root }, mode: 'boot', career: { s: { fight: null } } };
    const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document: { querySelector: (q) => (q === '#play' ? play : there.has(q) ? {} : null), getAnimations: () => [] }, innerWidth: w, innerHeight: h, PointerEvent: class { constructor(type) { this.type = type; } }, ...store }; win.window = win; vm.createContext(win); vm.runInContext(script, win);
    return { win, gong, stage, root, there, heard, lost: () => lost, rest: (sec) => { now += sec * 1000; }, ask: (step, n, page) => win.__oathPlay(step, { n, page, stopped: 0, w, h, edges: [0, 0, 0, 0] }), draw: () => stage.render({}, { aspect: w / h, matrixWorld: { elements: Array(16).fill(0) } }, (now += 1000) / 1000) };
  };
  const old = born(); old.win.gong = old.gong; Object.assign(old.gong, { ready: true, mode: 'title' }); old.there.add('#veil.off'); old.ask('title', 1, ''); for (let i = 0; i < 3; i++) { old.draw(); old.ask('title', 1, ''); } const id = /^done (\w+)\n/.exec(old.ask('title', 1, ''))[1], fall = () => old.ask('fall', 2, id);
  old.gong.mode = 'fight'; assert.equal(fall(), 'wait\nsomebody has just begun to touch it'); old.rest(4.9); assert.equal(fall(), 'wait\nsomebody has just begun to touch it'); assert.deepEqual([old.lost(), old.heard], [0, ['pointerdown', 'pointerup']], 'a card that goes away in the first three seconds is a habit of an iPhone, and the game does not count it');
  old.rest(0.2); for (let i = 0; i < 3; i++) assert.equal(fall(), 'wait\nits graphics are still there'); assert.equal(old.lost(), 1, 'once'); old.stage.lost = true; assert.equal(fall(), `done ${id}`);
  assert.equal(old.ask('fallen', 3, id), 'wait\nthe page of before is still there', 'for three seconds it says what has happened'); for (const step of ['menu', 'told', 'lying', 'go']) assert.equal(old.ask(step, 3, id), 'wait\nits graphics have been taken away', `${step}: it would wait for nothing`);
  // The one that takes its place.
  const next = born(), fallen = () => next.ask('fallen', 4, id); next.win.gong = next.gong; assert.equal(next.ask('fall', 2, id), `done ${/\w+$/.exec(next.ask('stop', 2, id).split('\n')[0])[0]}`, 'it may be here before anybody has asked'); assert.match(fallen(), /^wait\nthe page has started again, and the game is still being put together/); Object.assign(next.gong, { ready: true, mode: 'title' }); next.there.add('#veil.off');
  assert.equal(fallen(), 'wait\nthe page has started again, and the fight that was going on is lost'); next.gong.career.s.fight = {}; next.stage.fx.fade = 0.3;
  for (const said of ['no picture yet', 'no picture yet', '0 pictures since it is there', '1 pictures since it is there', 'the camera is still on its way']) { assert.deepEqual([fallen(), next.win.__oathCalm], [`wait\n${said}`, false]); next.draw(); } next.stage.fx.fade = 1; next.draw();
  const [done, line] = fallen().split('\n'); assert.match(done, /^done \w+$/); assert.notEqual(done, `done ${id}`); assert.equal(line, 'its graphics taken away in the middle of a fight | the page has started again: it has done it by itself, as when its graphics are taken away; the title is there 6 s after, and the fight has been put aside');
  // Its main page, from here on: the words, and the three buttons.
  const mine = done.slice(5), told = () => next.ask('told', 5, mine), words = { p: 'L’ultima volta il gioco si è bloccato.', fightBack: 'Riprendi l’incontro', fellOk: 'Va bene' }, box = { querySelector: (q) => { const k = /data-a="(\w+)"/.exec(q)?.[1] || q; return words[k] ? { textContent: ` ${words[k]} ` } : null; } }; next.gong.mode = 'menu';
  assert.equal(told(), 'wait\nthe main page says nothing of it'); next.root.querySelector = (q) => (q === '.say.with' ? box : null); assert.equal(told(), 'wait\nwhat he can do of it: Riprendi l’incontro, Va bene'); words.fellUndo = 'Rimetti com’era'; told(); next.draw(); told(); next.draw();
  assert.equal(told(), `${done}\nwhat the main page says of it | L’ultima volta il gioco si è bloccato. «Riprendi l’incontro» «Va bene» «Rimetti com’era»`);
  assert.match(read('UltimoGongUITests/PlayTests.swift'), /\n +step\("fall", [^\n]*\n +if step\("fallen", [^\n]*, within: 480\), step\("menu", [^\n]*\), step\("told", [^\n]*\) \{ picture\("10-dopo-un-blocco"\) \}\n/, 'last of all: after it the page is another one');
  // Of what has been pretended nothing is left to the next test, and a page that has started again by itself remembers why.
  const gone = [], tab = {}, store = { sessionStorage: tab, localStorage: { removeItem: (k) => gone.push(k) }, indexedDB: { deleteDatabase: (k) => gone.push(`${k}, all of it`) } }; born(store); assert.deepEqual(gone, [KEY, `${KEY}, all of it`]); born(store); assert.equal(gone.length, 2); born({ ...store, sessionStorage: {} }); assert.equal(gone.length, 4, 'and once more when the app is opened again');
});

test('for a photograph the page keeps still, and before the next one it draws again', () => {
  assert.match(PLAY, /\n    func picture\([^\n]*\n(?:        [^\n]*\n)*?        still\(name, within: seconds\)\n        if taken\(name\) \{ return \}\n/, 'while a page was drawing neither the Mac nor XCTest has taken one in a minute');
  for (const f of ['OpeningTests', 'PlayTests']) for (const body of read(`UltimoGongUITests/${f}.swift`).split(/\n    (?:private )?func /).slice(1)) for (const between of body.split(/\bpicture\(/).slice(1, -1)) assert.match(between, /\b(step|turn|opened|hear)\(/, `${body.split('(')[0]}: two photographs of the same picture`);
  assert.match(read('UltimoGongUITests/OpeningTests.swift'), /hear\("here", [^\n]*\n(?: +\/\/[^\n]*\n)* +step\("back", /);
  assert.match(read('UltimoGongUITests/PlayTests.swift'), /hear\("here", [^\n]*\n(?: +\/\/[^\n]*\n)* +if step\("pause", [^\n]*, within: (?:4[89]|[5-9]\d)\d\) \{ picture\("09-tornato"\) \}\n/, 'the time for a page to begin again, and a name that is true of both');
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
  for (const { l, name } of logs) assert.ok(l.endsWith(` || bash ios/ci/notes.sh ${name}`), l); assert.ok(OUTSIDE.includes('[ $bad = 0 ] || bash ios/ci/notes.sh "$part"\nclose\n'), 'and before it closes the app, that may take minutes');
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
  const shots = Object.fromEntries(files('UltimoGongUITests').map((f) => [f.replace('.swift', ''), [...read(`UltimoGongUITests/${f}`).matchAll(/\b(?:picture\(|title: )"([^"\\]+)"\)/g)].map((m) => m[1])])); assert.deepEqual([shots.OpeningTests.length, shots.PlayTests.length], [6, 13]); for (const all of Object.values(shots)) assert.equal(new Set(all).size, all.length);
  assert.deepEqual(Object.values(shots).flat().filter((n) => n.includes('orizzontale')).length, 3); assert.ok(sum.includes('/*{orizzontale,mai-lying}*.png'), 'the ones that are to be turned'); assert.ok(PLAY.includes('picture("mai-\\(word.components(separatedBy: ".").last'), 'and that is what the last one is called');
  assert.match(PLAY, /if heard\("done\.\\\(way\)", [^\n]+\{ tell\(way\) \}\) \{ return true \}\n +if Date\(\) < end \{ XCUIDevice\.shared\.orientation = /); assert.equal(PLAY.match(/XCUIDevice/g).length, 1, 'to turn the whole phone XCTest has waited for half an hour, and there nobody can interrupt it: only where the window has not turned by itself');
  const launched = [...PLAY.matchAll(/app\.launch\(\) \}\n(?: +continueAfterFailure = true[^\n]*\n)? +(\S[^\n]*)/g)].map((m) => m[1]); assert.equal(PLAY.match(/app\.launch\(\)/g).length, 2); assert.equal(launched.length, 2); for (const next of launched) assert.match(next, /^(if )?step\("title", /, 'the hello comes before the first picture: nothing is asked of the phone until the title is there');
  const played = PLAY.slice(PLAY.indexOf('private func play() {'), PLAY.indexOf('private func opened(title')), over = played.match(/\bturn\("[^)\n]+\)/g); assert.equal(over.length, 2); for (const one of over) assert.match(one, /, afterwards: true\)$/, 'and never where another stop comes after it: all that follows would be lost');
  const both = [...PLAY.matchAll(/^ +(.*)\bturn\("(\w+)", "[^"]+", by: [^)\n]+\)(.*)$/gm)]; assert.equal(both.length, 4); for (const [, before, how, after] of both) assert.ok(before === 'if ' && new RegExp(`^ \\{ picture\\("[^"]*-${{ lying: 'orizzontale', standing: 'verticale' }[how]}"\\) \\}$`).test(after), `${how}: the photograph with that name only of a phone that has turned`);
});

/** outside.sh on a Mac that is not there. tries: what each call of xcodebuild does, «ok», «early» and «mute» (it fails before any word), «fails» (after one), «blind» (after one, when the program that draws has gone), «tired» (it does not wait for its first photograph, and asks for the next), «hangs»; stays: how many times our app does not close when it is asked to; deaf: the simulators do not switch off;
    eye: how a photograph of the phone is taken, «ok», «late» (after a minute and a half, and whoever takes it does not hear that he has to stop), «half» (it is cut short); films: Xcode is filming the screen. The clock of the script runs two hundred times as fast. */
const pretended = ({ tries = '', stays = 0, deaf = false, eye = 'ok', films = false, minutes = 41, call = ['open', 'OpeningTests/testOpens', String(minutes)] }) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-mac-')), bin = path.join(home, 'bin'), out = path.join(home, 'out'), there = (f) => fs.existsSync(path.join(out, f)), text = (f) => (there(f) ? fs.readFileSync(path.join(out, f), 'utf8') : '');
  try {
    fs.mkdirSync(bin); const tool = (name, does) => fs.writeFileSync(path.join(bin, name), `#!/bin/bash\n${does}\n`, { mode: 0o755 }); fs.writeFileSync(path.join(home, 'clock'), 'sleep() { SECONDS=$((SECONDS + ${1%.*})); /bin/sleep 0.005; }\n'); // not «command sleep»: in the bash of a Mac it takes the place of the loop that asks for it, if that runs behind
    tool('xcbeautify', 'cat'); tool('pgrep', '[ -e "$MAC/open" ]'); tool('pkill', 'case "$*" in *CoreSimulator*) echo "all by force" ;; *) echo "by force" ;; esac >> "$MAC/asked"; rm -f "$MAC/open"'); tool('ps', `printf '%s\\n' ' 210.3 /a b/com.apple.WebKit.GPU'${films ? " ' 196.0 /a.framework/VTEncoderXPCService'" : ''} '  12.0 SpringBoard'`); tool('sysctl', 'echo "total = 2048.00M  used = 512.25M  free = 1535.75M  (encrypted)"');
    tool('xcrun', `case "$*" in 'simctl shutdown '*) if [ -e "$MAC/deaf" ]; then trap '' INT TERM; while :; do command sleep 0.02; done; fi ;; esac
case "$*" in
  'simctl terminate PHONE '*) echo close >> "$MAC/asked"; n=$(cat "$MAC/stays"); if [ "$n" -gt 0 ]; then echo $((n - 1)) > "$MAC/stays"; else rm -f "$MAC/open"; fi ;;
  'simctl shutdown PHONE') echo off >> "$MAC/asked"; rm -f "$MAC/open" ;; 'simctl shutdown all') echo 'all off' >> "$MAC/asked" ;; 'simctl bootstatus PHONE -b') echo on >> "$MAC/asked" ;; 'simctl io PHONE screenshot '*) : > "$MAC/seen"; case "$(cat "$MAC/eye")" in late) trap '' INT TERM; command sleep 0.4 ;; half) echo "$(cat "$MAC/screen"), and no" > "$5"; exit ;; esac; { cat "$MAC/screen"; echo IEND; } > "$5" ;; 'simctl spawn PHONE log show '*) cat "$MAC/diary" ;;
  *) echo "what is this? $*" >> "$MAC/asked" ;; esac`);
    tool('xcodebuild', `if [ "$1" = -help ]; then printf '%s\\n' '-maximum-test-execution-time-allowance SECONDS' '-collect-test-diagnostics on-failure|never'; exit; fi
echo "test, $(ls "$MAC" | grep -c '^open$') open, $TEST_RUNNER_OATH_MINUTES minutes" >> "$MAC/asked"; echo "$*" >> "$MAC/words"; touch "$MAC/open"; while [ "$1" != -resultBundlePath ]; do shift; done; mkdir "$2" || exit 64; read -r now later <<< "$(cat "$MAC/tries")"; echo "$later" > "$MAC/tries"
if [ "$now" = early ]; then echo '/a/b.swift:7: error: -[A b] : Failed to terminate it.prova:34375'; exit 65; fi
if [ "$now" = gone ]; then echo "2026-12-29 19:00:44.443449+0000 UltimoGongUITests-Runner[63118:190658] [Default] Failed to create a bundle instance representing '/Dead/temp.2nj03n/UltimoGongUITests.xctest'. Check that the bundle exists on disk."; exit 65; fi; if [ "$now" = mute ]; then echo 'UltimoGongUITests-Runner (48586) encountered an error (The test runner failed to initialize for UI testing. (Underlying Error: Timed out while loading Accessibility.))'; exit 65; fi; echo 'opened: hello after 36 s'
look() { echo "$1" > "$MAC/screen"; touch "$TEST_RUNNER_OATH_SHOTS/$1.ask"; }; there() { while [ -e "$TEST_RUNNER_OATH_SHOTS/$1.ask" ]; do command sleep 0.005; done; }; look 1-aperto
if [ "$now" = tired ]; then while [ ! -e "$MAC/seen" ]; do command sleep 0.005; done; rm "$TEST_RUNNER_OATH_SHOTS/1-aperto.ask"; look 2-dopo-10-secondi; there 2-dopo-10-secondi; else there 1-aperto; fi; echo 'title | there' > "$TEST_RUNNER_OATH_SHOTS/played.txt"
if [ "$now" = blind ]; then echo '2026-12-29 20:27:56.496 E  UltimoGong[3:1] [com.apple.WebKit:Process] 0x11f0d81e0 - GPUProcessProxy::gpuProcessExited: reason=Crash' >> "$MAC/diary"; echo '/a/b.swift:8: error: -[A b] : the main page: the page has not said done.menu after 12 s. the page has started again'; D=~/Library/Logs/DiagnosticReports; mkdir -p "$D"; echo 'the report of what draws' > "$D/com.apple.WebKit.GPU-1.ips"; exit 65; fi
if [ "$now" = fails ]; then echo '/a/b.swift:9: error: -[A b] : Failed to launch com.apple.Preferences'; D=~/Library/Logs/DiagnosticReports; mkdir -p "$D"; for of in UltimoGong iconservicesagent; do echo "the report of $of" > "$D/$of-1.ips"; done; exit 65; fi
if [ "$now" = hangs ]; then echo '    t =    48.15s Setting device orientation'; trap '' INT TERM; while :; do command sleep 0.02; done; fi`);
    fs.writeFileSync(path.join(home, 'tries'), tries); fs.writeFileSync(path.join(home, 'stays'), String(stays)); if (deaf) fs.writeFileSync(path.join(home, 'deaf'), ''); fs.writeFileSync(path.join(home, 'eye'), eye); fs.writeFileSync(path.join(home, 'diary'), ['[com.apple.WebKit:Process] GPUProcessProxy::gpuProcessExited: reason=IdleExit', ...Array(500).fill('[com.apple.WebKit:Media] AudioNode'), '[oath:page] hello'].map((l) => `2026-12-29 09:23:05.198 Df UltimoGong[3:1] ${l}\n`).join('')); for (const f of ['open', 'words']) fs.writeFileSync(path.join(home, f), '');
    const r = spawnSync('bash', ['ios/ci/outside.sh', ...call], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 60000, env: { PATH: `${bin}:${process.env.PATH}`, HOME: home, MAC: home, RUNNER_TEMP: home, PHONE: 'PHONE', PROJECT: '-project x -scheme y', BASH_ENV: path.join(home, 'clock') } });
    return { code: r.status, says: r.stdout + r.stderr, asked: fs.readFileSync(path.join(home, 'asked'), 'utf8').trim().split('\n').map((l) => l.replace(/\d+ minutes$/, (n) => (parseInt(n) >= 12 ? 'enough' : n))), words: fs.readFileSync(path.join(home, 'words'), 'utf8').trim().split('\n'), shots: Object.fromEntries((there('pictures/open') ? fs.readdirSync(path.join(out, 'pictures/open')) : []).filter((f) => f.endsWith('.png')).map((f) => [f, text(`pictures/open/${f}`)])), said: text('open-said.log'), crash: text('open-crash.log'), lines: text('pictures/open/played.txt'), first: text('open-first.log'), before: [text('open-first-said.log'), text('open-first-crash.log')], log: text('open.log'), results: ['open', 'open-first'].filter((f) => there(`${f}.xcresult`)) };
  } finally { fs.rmSync(home, { recursive: true, force: true }); }
};

test('on a pretended Mac: when a test begins the simulator has just been switched on and nothing of ours is open, only one that failed before any word is done twice, and one that hangs is stopped', () => {
  const ok = pretended({ tries: 'ok' }), seen = { '1-aperto.png': '1-aperto\nIEND\n' }; assert.deepEqual([ok.code, ok.asked, ok.shots, ok.lines, ok.results], [0, ['close', 'off', 'on', 'test, 0 open, enough', 'close'], seen, 'title | there\n', ['open']]); assert.doesNotMatch(ok.says, /::/);
  assert.match(ok.words[0], /^test-without-building -project x -scheme y -destination id=PHONE .*-only-testing:UltimoGongUITests\/OpeningTests\/testOpens -resultBundlePath \S+\/out\/open\.xcresult -test-timeouts-enabled YES -default-test-execution-time-allowance (\d+) -maximum-test-execution-time-allowance \1 -collect-test-diagnostics never$/);
  const stays = pretended({ tries: 'ok', stays: 1 }); assert.deepEqual([stays.code, stays.asked.slice(0, 5)], [0, ['close', 'by force', 'off', 'on', 'test, 0 open, enough']]);
  const early = pretended({ tries: 'early ok' }); assert.deepEqual([early.code, early.asked, early.results], [0, ['close', 'off', 'on', 'test, 0 open, enough', 'close', 'off', 'on', 'test, 0 open, enough', 'close'], ['open', 'open-first']]); assert.match(early.says, /^::warning title=OpeningTests\/testOpens has been done twice::.*: Failed to terminate it\.prova:34375%0A$/m); assert.match(early.first, /Failed to terminate/); assert.match(early.log, /hello after/);
  const gone = pretended({ tries: 'gone ok' }); assert.deepEqual([gone.code, gone.words.length, gone.results], [0, 2, ['open', 'open-first']], 'the simulator has thrown the tests away before they began'); assert.match(gone.says, /has been done twice::.*Failed to create a bundle instance/);
  const mute = pretended({ tries: 'mute ok' }); assert.deepEqual([mute.code, mute.words.length], [0, 2], 'or it did not get ready to be looked at'); assert.match(mute.says, /has been done twice::The first time the simulator failed before the app had said a word: .*failed to initialize for UI testing/);
  const blind = pretended({ tries: 'blind ok' }); assert.deepEqual([blind.code, blind.asked, blind.results, blind.lines, blind.said, blind.before[1]], [0, ['close', 'off', 'on', 'test, 0 open, enough', 'close', 'off', 'on', 'test, 0 open, enough', 'close'], ['open', 'open-first'], 'title | there\n', '', 'the report of what draws\n'], 'the program of the simulator that draws has gone while the test was going on: the game has started again by itself, and there was nothing left to wait for');
  assert.match(blind.says, /^::warning title=OpeningTests\/testOpens has been done twice::The first time the simulator lost the program that draws while the test was going on: 20:27:56 Crash%0A$/m); assert.match(blind.before[0], /^2026-12-29 09:23:05\.198 .*reason=IdleExit\n2026-12-29 20:27:56\.496 .*reason=Crash\n---- the last lines\n/, 'and of that time everything is kept'); assert.doesNotMatch(blind.says, /::error/);
  assert.equal(pretended({ tries: 'blind fails' }).crash, 'the report of UltimoGong\n', 'the second time it is of the second time that one reads'); const late = pretended({ tries: 'blind ok', minutes: 12 }); assert.deepEqual([late.code, late.words.length, late.results], [65, 1, ['open']]); assert.match(late.says, /^::warning title=OpeningTests\/testOpens::The simulator has lost the program that draws while the test was going on, and there is no time to do it again: 20:27:56 Crash%0A$/m);
  assert.deepEqual(['early early', 'mute blind', 'blind blind', 'fails ok'].map((tries) => { const r = pretended({ tries }); return [r.code, r.words.length, /done twice/.test(r.says)]; }), [[65, 2, true], [65, 2, true], [65, 2, true], [65, 1, false]], 'twice, and never a third time; once the app has spoken, and what draws is still there, it is of the app that the test speaks'); assert.match(pretended({ tries: 'fails' }).says, /^::error file=a\/b\.swift,line=9,title=open::-\[A b\] : Failed to launch com\.apple\.Preferences$/m, 'and it says it at once');
  const hangs = pretended({ tries: 'hangs', minutes: 6 }); assert.deepEqual([hangs.code, hangs.words.length, hangs.shots, hangs.lines], [124, 1, seen, 'title | there\n'], 'what it had done until then is there'); assert.match(hangs.says, /^::error title=OpeningTests\/testOpens::It did not end within its minutes and was stopped\. The last thing that it was doing: t = +48\.15s Setting device orientation%0AWho was using the processor: \d\d:\d\d:\d\d swap 512\.25M, \d+ GB free, com\.apple\.WebKit\.GPU 210\.3%25, SpringBoard 12\.0%25%0A$/m);
  const off = pretended({ call: ['off'] }); assert.deepEqual([off.code, off.asked, off.words], [0, ['all off'], ['']], 'and when nobody needs them any more');
  assert.deepEqual([{ call: ['off'], deaf: true }, { tries: 'ok', deaf: true }].map((w) => { const r = pretended(w); return [r.code, r.asked]; }), [[0, ['all by force']], [0, ['close', 'all by force', 'on', 'test, 0 open, enough', 'close']]], 'a simulator that does not hear is not waited for');
  const crowd = new RegExp(/pkill -KILL -f '([^']+)'/.exec(OUTSIDE)[1]), id = '/Users/runner/Library/Developer/CoreSimulator/Devices/5A3C/data'; // what its programs are called on a Mac, and those that must stay
  for (const p of [`launchd_sim ${id}/var/run/launchd_bootstrap.plist`, '/Library/Developer/CoreSimulator/Volumes/iOS_23F77/Library/Developer/CoreSimulator/Profiles/Runtimes/iOS 26.5.simruntime/Contents/Resources/RuntimeRoot/System/Library/CoreServices/SpringBoard.app/SpringBoard', `${id}/Containers/Bundle/Application/7B/UltimoGong.app/UltimoGong`]) assert.match(p, crowd);
  for (const p of ['/Applications/Xcode_26.6.app/Contents/Developer/usr/bin/xcodebuild build -project ios/UltimoGong.xcodeproj -destination id=5A3C', '/Library/Developer/PrivateFrameworks/CoreSimulator.framework/Versions/A/XPCServices/com.apple.CoreSimulator.CoreSimulatorService.xpc/Contents/MacOS/com.apple.CoreSimulator.CoreSimulatorService', '/Users/runner/runners/2.330.0/bin/Runner.Worker spawnclient', '/bin/bash -e /Users/runner/work/_temp/1.sh']) assert.doesNotMatch(p, crowd);
});

test('on a pretended Mac: a photograph has the name of what is in it, and one that comes too late has none; of a test that has failed the phone tells first what has become of its programs', () => {
  assert.deepEqual(pretended({ tries: 'ok', eye: 'late' }).shots, { '1-aperto.png': '1-aperto\nIEND\n' }, 'late, and who has asked is still there');
  assert.deepEqual(pretended({ tries: 'tired', eye: 'late' }).shots, { '2-dopo-10-secondi.png': '2-dopo-10-secondi\nIEND\n' }, 'the first comes when something else is on the screen: once «01-titolo» was the shop'); assert.deepEqual(pretended({ tries: 'ok', eye: 'half' }).shots, {}, 'and one that is not all there is none');
  const bad = pretended({ tries: 'fails' }); assert.deepEqual([bad.said.split('\n').map((l) => l.replace(/^2026\S+ \S+ Df UltimoGong\[3:1\] /, '')), bad.crash], [['[com.apple.WebKit:Process] GPUProcessProxy::gpuProcessExited: reason=IdleExit', '---- the last lines', '[com.apple.WebKit:Process] GPUProcessProxy::gpuProcessExited: reason=IdleExit', '[oath:page] hello', ''], 'the report of UltimoGong\n'], 'not five hundred lines of its sound, and not the reports of the Mac');
});

test('the first thing that is told of the tests from outside: how each has gone, how long it has waited, and which photographs the Mac has not taken', { skip: !fs.existsSync(YML) }, () => {
  const { all, at } = workflow(), step = all[at('Pictures and summary')], shell = /\n +(outside=\([^\n]*)[\s\S]*?\n( +for part in "\$\{outside\[@\]\}"; do\n[\s\S]*?\n +done > "\$out\/waited\.log"\n)/.exec(step.replace('out="$RUNNER_TEMP/out"; ', '\n ')), log = (name, how, ...lines) => `${lines.join('\n')}\nTest Case '-[UltimoGongUITests.${name}]' ${how} (404.473 seconds).\n`;
  const said = onAMac({ files: { step: `out="$RUNNER_TEMP/out"; ${shell[1]}\n${shell[2]}cat "$out/waited.log"\n`, 'out/open.log': log('OpeningTests testOpens', 'failed', 'opened: hello after 113 s', '1-aperto, first the page keeps still: done.still after 1 s', '1-aperto: the Mac has not taken this picture, nobody answers there', 'it goes on drawing: done.go after 2 s', '2-dopo: the Mac has not taken this picture, it has not come, or it is empty'), 'out/play.log': log('PlayTests testPlays', 'passed', 'opened: hello after 63 s', 'another app in front: the phone after 22 s'), 'out/turn.log': 'opened: hello after 95 s\n' }, does: {} }, ({ home, run }) => run('--noprofile', '--norc', '-eo', 'pipefail', path.join(home, 'step')));
  assert.deepEqual([said.code, said.wrong, said.says.split('\n')], [0, '', ['testOpens (open) | failed after 404 s', 'open, how long each step took | opened 113 s; it goes on drawing 2 s', 'open, photographs that the Mac has not taken, and so without the island | 1-aperto, 2-dopo', 'turn | it has not come to the end', 'turn, how long each step took | opened 95 s', 'testPlays (play) | passed after 404 s', 'play, how long each step took | opened 63 s; another app in front, the phone itself 22 s', '']]);
  assert.ok(PLAY.includes(': the Mac has not taken this picture, '));
});

test('nobody films the screen while the tests look at the app from outside: on a Mac that draws with its processor the film took more than the page, and two of them ran out of time', () => {
  const scheme = read('UltimoGong.xcodeproj/xcshareddata/xcschemes/UltimoGong.xcscheme'), action = /<TestAction\b[^>]*>/.exec(scheme)[0], made = fs.readFileSync(new URL('../tools/make_xcodeproj.rb', import.meta.url), 'utf8');
  for (const [k, v] of [['systemAttachmentLifetime', 'keepNever'], ['preferredScreenCaptureFormat', 'screenshots']]) { assert.match(action, new RegExp(`\\s${k} = "${v}"`)); assert.ok(made.includes(`'${k}' => '${v}'`), 'and the project that is made again has it too'); }
  assert.ok(PLAY.includes('.lifetime = .keepAlways'), 'the photographs of the tests themselves stay'); const film = pretended({ tries: 'ok', films: true }); assert.equal(film.code, 0); assert.match(film.says, /^::warning title=OpeningTests\/testOpens::[^\n]* the Mac was filming the screen: VTEncoderXPCService 196\.0%25%0A$/m, 'and if it does all the same one has to know');
});

const MADE = read('ci/made-up.sh');
test('nothing is asked of a simulator without a limit of its own: once the last request of a step that had gone well never came back, and took all its minutes', { skip: !fs.existsSync(YML) }, () => {
  const asks = (text) => text.split('\n').filter((l) => !/^\s*#/.test(l)).flatMap((l) => [...l.matchAll(/(.*?)\bxcrun simctl (\S+)/g)].map(([, before, what]) => ({ before, what, l }))), yml = asks(fs.readFileSync(YML, 'utf8')), own = files('ci').flatMap((f) => asks(read(`ci/${f}`)));
  assert.ok(yml.length >= 3 && own.length >= 7, `${yml.length} and ${own.length}`); for (const { before, l } of yml) assert.match(before, /\bbash ios\/ci\/within\.sh \d+ $/, l.trim());
  const free = own.filter(({ before }) => !/\bwithin ("\$\w+"|\d+) $/.test(before)); assert.deepEqual(free.map((x) => x.what), ['spawn'], 'one alone never ends by itself'); assert.match(free[0].l, /^set -m; xcrun simctl spawn "\$PHONE" log stream [^\n]*& ear=\$!; set \+m$/); assert.match(MADE, /^leave\(\) \{[^\n]*\$\{ear:\+"-\$ear" "\$ear"\}[^\n]*\}; trap leave EXIT;/m, 'and it is closed with the script');
});

/** A folder with the programs of a Mac that is not there, and a clock that runs two hundred times as fast: { does: { name: its shell }, files: { name: what is in it } }. The job is run in it, and then it goes away. */
const onAMac = ({ does, files: kept = {} }, job) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'oath-mac-')), bin = path.join(home, 'bin'), text = (f) => { try { return fs.readFileSync(path.join(home, f), 'utf8'); } catch { return null; } };
  try {
    fs.mkdirSync(bin); fs.writeFileSync(path.join(home, 'clock'), 'sleep() { SECONDS=$((SECONDS + ${1%.*})); /bin/sleep 0.005; }\n'); for (const [f, t] of Object.entries(kept)) { fs.mkdirSync(path.dirname(path.join(home, f)), { recursive: true }); fs.writeFileSync(path.join(home, f), t); } for (const [f, t] of Object.entries(does)) fs.writeFileSync(path.join(bin, f), `#!/bin/bash\n${t}\n`, { mode: 0o755 });
    const run = (...words) => { const r = spawnSync('bash', words, { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 60000, env: { PATH: `${bin}:${process.env.PATH}`, HOME: home, MAC: home, RUNNER_TEMP: home, GITHUB_ENV: path.join(home, 'env'), PHONE: 'PHONE', BASH_ENV: path.join(home, 'clock') } }); return { code: r.status, says: r.stdout, wrong: r.stderr }; };
    return job({ home, run, text });
  } finally { for (const f of ['app', 'ear']) { const id = +text(f); if (id > 1) try { process.kill(id); } catch { /* it has gone already */ } } fs.rmSync(home, { recursive: true, force: true }); }
};
/** made-up.sh there. hangs: the requests that never come back; hello: «stream», it is heard as it comes, «show», only looking back, «never»; dies: the app closes by itself; minutes: how many it has. */
const madeUp = ({ hangs = [], hello = 'stream', dies = false, minutes = 27, app = 'UltimoGong.app' }) => onAMac({ files: { hangs: hangs.join('\n'), hello, dies: String(dies), 'UltimoGong.app/UltimoGong': 'x', 'data/Documents/x': '' }, does: {
  top: "printf '%s\\n' MEM ' 377M+'", pgrep: 'echo 77', du: "printf '23M\\t%s\\n' \"$2\"",
  xcrun: `what="$2 \${4##*/}"; [ "$2" != spawn ] || what="spawn $5"; [ "$2" != bootstatus ] || what=bootstatus; [ "$2" != io ] || what="io \${5##*/}"; echo "$what" >> "$MAC/asked"
if grep -qxF "$what" "$MAC/hangs"; then case "$what" in terminate*) trap '' INT TERM; while :; do command sleep 0.02; done ;; esac; exec /bin/sleep 60; fi
case "$what" in
  'get_app_container '*) echo "$MAC/data" ;; 'io '*) echo png > "$5" ;; 'terminate it.prova.oath') kill "$(cat "$MAC/app")" ;;
  'launch '*) if [ "$(cat "$MAC/dies")" = true ]; then long=0.05; mkdir -p ~/Library/Logs/DiagnosticReports; printf '%s\\n' '{"app_name":"UltimoGong"}' '{"exception":{"type":"EXC_CRASH","signal":"SIGABRT"},"termination":{"indicator":"Abort trap: 6"}}' > ~/Library/Logs/DiagnosticReports/UltimoGong-1.ips; else long=60; fi; /bin/sleep $long > /dev/null 2>&1 & echo $! > "$MAC/app"; echo "$4: $!" ;;
esac
line='2026-12-29 10:04:12.524 Df UltimoGong[77797:39a6d] [oath:page] hello, version 1.0.0 (1)'
case "$what, $(cat "$MAC/hello")" in
  'spawn stream, show') exit 1 ;; 'spawn show, show') echo "$line" ;;
  'spawn stream, '*) echo $$ > "$MAC/ear"; echo 'Filtering the log data using "subsystem == "oath" AND composedMessage BEGINSWITH "hello, version""'; if [ "$(cat "$MAC/hello")" = stream ]; then /bin/sleep 0.1; echo "$line"; fi; exec /bin/sleep 60 ;;
esac
exit 0` } }, ({ home, run, text }) => {
  const r = run('ios/ci/made-up.sh', app && path.join(home, app), 'it.prova.oath', 'macos-26', String(minutes)), asked = (text('asked') || '').trim().split('\n'); let ear = 'still there'; for (let k = 0; k < 50 && ear !== 'closed'; k++) { try { if (/\) Z /.test(fs.readFileSync(`/proc/${+text('ear')}/stat`, 'utf8'))) ear = 'closed'; } catch { ear = 'closed'; } if (ear !== 'closed') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); }
  return { ...r, asked: asked.filter((w, i) => w !== asked[i - 1]), numbers: text('out/numbers.txt'), shots: ['0-mai', '1-aperta'].filter((f) => text(`out/pictures/made-up/${f}.png`)), career: text('data/Library/Application Support/career.json'), ear };
});

test('on a pretended Mac: the build with made-up ids is opened, photographed and weighed; what does not come back from the simulator is stopped, and only what keeps the build from being seen is a red step', { skip: !fs.existsSync(YML) }, () => {
  const ok = madeUp({}); assert.equal(ok.code, 0, ok.says + ok.wrong); assert.ok(ok.asked.includes('spawn stream')); assert.deepEqual(ok.asked.filter((w) => !w.startsWith('spawn')), ['bootstatus', `terminate ${config('App').OATH_BUNDLE_ID}`, 'install UltimoGong.app', 'get_app_container it.prova.oath', 'launch it.prova.oath', 'io 1-aperta.png', 'terminate it.prova.oath']); // whoever listens runs beside the others, and his turn is any
  assert.match(ok.numbers, /^weight of the app \| 23M\nfrom the launch to the hello of the page \| about \d+ s\nmemory after the title \| app 377MB, page 377MB, what draws it 377MB\n$/); assert.equal(ok.says, ok.numbers); assert.deepEqual([ok.shots, ok.ear, JSON.parse(ok.career).set.quality], [['1-aperta'], 'closed', 1]);
  // The run of 29 December: everything was there, and the last request never came back.
  const last = madeUp({ hangs: ['terminate it.prova.oath'] }); assert.deepEqual([last.code, last.shots], [0, ['1-aperta']]); assert.equal(last.numbers.split('\n').length, 4); assert.match(last.says, /^::warning title=The simulator with the build for the shop \(macos-26\)::It was slow, and the build is well\. «simctl terminate» has not come back within 60 s\. $/m); assert.doesNotMatch(last.says, /::error/);
  assert.deepEqual([madeUp({ hello: 'show' })].map((r) => [r.code, r.asked.includes('spawn show')]), [[0, true]], 'whoever listens has heard nothing: it is found looking back');
  const says = (ways, code, what) => { const r = madeUp(ways); assert.equal(r.code, code, r.says + r.wrong); assert.match(r.says, what); assert.equal(r.says.match(/::error/g).length, 1); assert.equal(r.ear, 'closed'); return r; }, head = '^::error title=The build for the shop with made-up ids \\(macos-26\\)::';
  says({ hangs: ['install UltimoGong.app'], minutes: 2 }, 1, new RegExp(`${head}It has come out, and the simulator has not taken it: «simctl install» has ended with 124\\. «simctl install» has not come back within \\d+ s\\. $`, 'm'));
  assert.deepEqual(says({ hangs: ['launch it.prova.oath'], minutes: 2 }, 1, new RegExp(`${head}It cannot be opened\\. The phone has written no report of a crash\\. .*«simctl launch» has not come back within \\d+ s\\.`, 'm')).shots, ['0-mai']);
  says({ hello: 'never', dies: true }, 1, new RegExp(`${head}It has closed by itself, \\d+ s after it was opened\\. EXC_CRASH, SIGABRT, Abort trap: 6\\. $`, 'm'));
  assert.ok(+/after (\d+) s its page has not said hello/.exec(says({ hello: 'never', minutes: 6, hangs: ['io 0-mai.png'] }, 1, new RegExp(`${head}It is open, but after \\d+ s its page has not said hello\\.`, 'm')).says)[1] <= 6 * 60 - 140, 'and all of it stays within its minutes');
  says({ app: '' }, 1, new RegExp(`${head}It has been compiled, and there is no app\\.`, 'm'));
  const { all, limit, at } = workflow(), step = all[at('With made-up ids')], [, id, minutes] = /\bid=([\w.]+);[\s\S]*"OATH_BUNDLE_ID=\$id"[\s\S]*\|\| bash ios\/ci\/notes\.sh made-up\n +bash ios\/ci\/made-up\.sh "\$\(find [^\n]+ \| head -1\)" "\$id" "\$\{\{ matrix\.mac \}\}" (\d+)\n/.exec(step); assert.equal(id, 'it.prova.oath'); assert.ok(+minutes >= 24 && limit(step) >= +minutes + 10, 'the compiler has its time too');
});

test('a Mac is asked for its simulators once more when it does not answer, and the newest and the oldest iPhone are chosen', { skip: !fs.existsSync(YML) }, () => {
  const { all, at } = workflow(), shell = all[at('Look for a simulator')].split(/\n +run: \|\n/)[1].replace(/^ {10}/gm, ''), phone = (udid, name) => ({ udid, name, isAvailable: true }), R = 'com.apple.CoreSimulator.SimRuntime.';
  const list = JSON.stringify({ devices: { [`${R}iOS-26-2`]: [phone('A', 'iPhone 16 Pro')], [`${R}iOS-26-10`]: [phone('T', 'iPad Pro'), phone('B', 'iPhone 17 Pro'), phone('C', 'iPhone Air')], [`${R}iOS-16-4`]: [phone('D', 'iPhone 14')], [`${R}tvOS-26-5`]: [phone('E', 'iPhone, that it is not')] } });
  const look = (late, devices = list) => onAMac({ files: { late: String(late), list: devices, step: shell }, does: { xcodebuild: 'echo Xcode 26.6', xcrun: `case "$*" in 'simctl list devices available -j') n=$(cat "$MAC/late"); if [ "$n" -gt 0 ]; then echo $((n - 1)) > "$MAC/late"; exec /bin/sleep 60; fi; cat "$MAC/list" ;; 'simctl list runtimes'*) printf '%s\\n' '== Runtimes ==' 'iOS 26.2 (26.2 - 23C54)' 'iOS 26.10 (26.10 - 23F77)' ;; *) echo "what is this? $*"; exit 1 ;; esac` } }, ({ home, run, text }) => ({ ...run('--noprofile', '--norc', '-eo', 'pipefail', path.join(home, 'step')), env: text('env') }));
  const chosen = 'PHONE=B\nPHONE_NAME=iPhone 17 Pro 26.10\nOLD=A\nOLD_NAME=iPhone 16 Pro 26.2\n', ok = look(0); assert.deepEqual([ok.code, ok.env], [0, chosen], ok.says + ok.wrong); assert.match(ok.says, /^::notice title=Simulators::the newest: iPhone 17 Pro 26\.10; the oldest: iPhone 16 Pro 26\.2; systems: iOS 26\.2 iOS 26\.10 $/m); assert.doesNotMatch(ok.says, /::(warning|error)/);
  const once = look(1); assert.deepEqual([once.code, once.env], [0, chosen]); assert.match(once.says, /^::warning title=Simulators::/m);
  const never = look(9); assert.deepEqual([never.code, never.env], [1, null]); assert.match(never.says, /^::error title=Simulators::This Mac has no iPhone to pretend: == Runtimes ==%0A/m); assert.equal(look(0, '{"devices":{}}').code, 1);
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
