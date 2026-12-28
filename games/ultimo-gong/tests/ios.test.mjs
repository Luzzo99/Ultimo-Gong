// The app for iPhone, for what can be looked at without a Mac: its settings, its lists, the script that stops a build that is not ready. Run: node --test tests/ios.test.mjs
import './three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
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

test('how hot the phone is and whether it saves power go to the page, and nowhere else', () => {
  const heat = read('UltimoGong/Heat.swift'), shell = read('UltimoGong/Shell.swift'), view = read('UltimoGong/GameViewController.swift');
  assert.match(shell, /var caps = \[[^\]]*"heat"\]/); assert.ok(shell.includes('"heat": heat.now()')); assert.match(shell, /heat\.heard = \{[^}]*bridge\.greeted == true && UIApplication\.shared\.applicationState == \.active \}/);
  for (const n of ['ProcessInfo.thermalStateDidChangeNotification', '.NSProcessInfoPowerStateDidChange']) assert.ok(view.includes(`#selector(warmer), name: ${n}`), n);
  assert.match(view, /@objc private nonisolated func warmer\(\) \{\s*Task \{ @MainActor in shell\.heat\.look\(\) \}/, 'they come on any thread'); assert.match(view, /tell\("app\.resume"\)\s*shell\.heat\.look\(\)/, 'what has changed while nobody was looking');
  assert.ok(!/print\(|Logger|NSLog|os_log|[Mm]etrics|URLSession/.test(heat));
  assert.deepEqual([...shop.matchAll(/Logger\([^)]*\)\.\w+\("([^"]*)"/g)].map((m) => m[1].replace(/\\\(\w+, privacy: \.public\)/g, '…')), ['hello, version … (…)'], 'a build for the shop writes one line, and it says only which one it is');
  assert.equal(shop.match(/\bLogger\b/g).length, 1); assert.ok(!/\bprint\(|debugPrint|NSLog|os_log|OSLog/.test(shop), 'and there is no other way out');
});

// ---- the test that plays from outside: ios/UltimoGongUITests/PlayTests.swift asks, ios/UltimoGong/Rehearsal.swift answers
const REHEARSAL = read('UltimoGong/Rehearsal.swift'), PLAY = read('UltimoGongUITests/PlayTests.swift'), steps = JSON.parse(/static let steps = (\[[^\]]+\])/.exec(REHEARSAL)[1]), script = /return #"""\n([\s\S]+?)\n\s*"""#/.exec(REHEARSAL)[1];

test('nothing of the test that plays from outside goes to the shop', () => {
  assert.match(REHEARSAL, /^#if DEBUG\n[\s\S]+\n#endif\n$/); assert.equal(REHEARSAL.match(/^\s*#(if|endif)/gm).length, 2, 'the whole file, and nothing left out');
  for (const word of ['ehearsal', 'OATH_', '__oathPlay', '__oathCalm', 'oath.do', 'oath.done', 'nonPersistent', 'CFNotificationCenter', 'ProcessInfo.processInfo.environment']) { assert.ok(code.includes(word), word); assert.ok(!shop.includes(word), `${word} in a build for the shop`); }
  assert.match(shop, /private static func made\(\) -> Shell \{\s*return Shell\(\)\s*\}/); assert.match(shop, /private static let light: String = \{\s*return ""\s*\}\(\)/); assert.match(shop, /private static var probed: Bool \{\s*(return )?false\s*\}/);
});

test('every step that the test asks for is one that the page can answer, and what it looks for in the page is there', () => {
  const asked = [...PLAY.matchAll(/\b(?:step|turn|tell)\("(\w+)"/g)].map((m) => m[1]); assert.deepEqual([...new Set(asked)].sort(), [...steps].sort());
  const own = script.slice(script.indexOf('const steps = {'), script.indexOf('const HALLS')); for (const s of steps) assert.match(own, new RegExp(`\\b${s}: (\\(|turned)`), s);
  const web = (f) => fs.readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8'), src = fs.readdirSync(new URL('../web/src/', import.meta.url)).map((f) => web(`src/${f}`)).join('\n'), has = (text, ...words) => { for (const w of words) assert.ok(w instanceof RegExp ? w.test(text) : text.includes(w), String(w)); };
  has(web('index.html'), 'id="ui"', 'id="veil"', 'id="play"'); has(src, 'data-page="home"', 'data-page="career"', 'data-page="shop"', 'class="modal prv"', '`say:${', "'child'", 'class="sheet stop"', /btn\('resume'/, 'class="knob', "'gone'", "'--st'", "id: 'metronomo'", 'get asks()');
  has(web('src/main.js'), 'window.gong = ', ...['enter', 'fight', 'resize'].map((w) => new RegExp(`^  (async )?${w}\\(`, 'm')), ...['ready', 'mode', 'paused', 'bout', 'faults', 'ui', 'stage'].map((w) => new RegExp(`\\bthis\\.${w}\\b`))); has(web('src/stage.js'), /^  render\(/m, ...['w', 'h', 'lost', 'canvas'].map((w) => new RegExp(`\\bthis\\.${w}\\b`)));
});

test('the page says that it has been turned when it has drawn it so, and never because some time has gone by', () => {
  let now = 0, w = 402, h = 874; const canvas = { width: 804, height: 1748, getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) }, stage = { canvas, w, h, aspect: w / h, lost: false, fx: { fade: 1 }, render() {} }, root = { firstElementChild: { dataset: { page: 'home' } } };
  const win = { performance: { now: () => now }, requestAnimationFrame() {}, clearInterval() {}, document: { querySelector: () => null, getAnimations: () => [] }, innerWidth: w, innerHeight: h }; win.window = win; vm.createContext(win); vm.runInContext(script, win);
  const ask = (step, n = 1) => win.__oathPlay(step, { n, page: '', w, h, edges: [62, 0, 34, 0] }), draw = (sw, sh, aspect = sw / sh) => { Object.assign(stage, { w: sw, h: sh }); Object.assign(canvas, { width: sw * 2, height: sh * 2 }); now += 1000; stage.render({}, { aspect, matrixWorld: { elements: Array(16).fill(0) } }, now / 1000); };
  assert.equal(ask('lying'), 'wait\nthe page is still being read'); win.gong = { stage, ui: { root }, mode: 'menu', resize() {} }; assert.equal(ask('lying'), 'wait\nthe phone is still as it was'); draw(402, 874);
  [w, h] = [874, 402]; [win.innerWidth, win.innerHeight] = [w, h]; for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nno picture since it was turned'); now += 60000; }
  draw(402, 874, 1); for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nthe scene is made for 402 × 874, its points are 804 × 1748, the camera sees 1.000 and not 2.174'); now += 60000; } // the fault of the first run, for as long as it lasts
  draw(874, 402); draw(874, 402); for (let i = 0; i < 9; i++) { assert.equal(ask('lying'), 'wait\nit is right, and has to stay so'); now += 60000; } draw(874, 402);
  assert.match(ask('lying'), /^done \w+\nturned, now it is lying, main page \| before: window 402 × 874, canvas 402 × 874, scene 402 × 874, camera 0\.460; after: window 874 × 402, canvas 874 × 402, scene 874 × 402, camera 2\.174; right [\d.]+ s after the phone, with 1 pictures of another shape first: 402 × 874 seen as 1\.000$/);
  assert.match(ask('mend', 2), /^wait\nno picture since then$/); draw(874, 402, 1); assert.match(ask('mend', 2), /^done \w+\nmeasured again by hand, main page \| before: .*camera 2\.174; after: .*camera 1\.000$/, 'and here only what it finds'); assert.equal(ask('nothing', 3).split('\n')[0], 'wait');
});

const YML = new URL('../../../.github/workflows/oath-ios.yml', import.meta.url);
test('a push asks for the three machines that are free, and never for one that is paid for', { skip: !fs.existsSync(YML) }, () => {
  const y = fs.readFileSync(YML, 'utf8'), free = ['macos-26-intel', 'macos-26', 'macos-15'];
  assert.deepEqual(JSON.parse(/\|\| '(\[[^\]]+\])'\) \}\}/.exec(y)[1]), free); assert.ok(y.includes(`options: [${free.join(', ')}]`)); assert.deepEqual([...y.matchAll(/runs-on: (.+)/g)].map((m) => m[1]), ['${{ matrix.mac }}', 'ubuntu-latest'], 'the last one only puts the photographs in a draft'); assert.ok(!/macos-[\w.-]*large/.test(y));
});

test('on the Mac each step has a limit of its own, and the one that plays comes after the others and before the build for the shop', { skip: !fs.existsSync(YML) }, () => {
  const app = fs.readFileSync(YML, 'utf8').split('\n  pictures:\n')[0], all = app.split(/\n      - (?=name:|uses:)/).slice(1), limit = (t) => +(/^ +timeout-minutes: (\d+)/m.exec(t)?.[1] || 0), at = (name) => { const i = all.findIndex((t) => t.startsWith(`name: ${name}`)); assert.ok(i >= 0, name); return i; };
  for (const t of all) assert.ok(limit(t) > 0, `no timeout-minutes for «${t.split('\n')[0]}»`); const whole = +/^    timeout-minutes: (\d+)/m.exec(app)[1]; assert.ok(whole >= 180 && whole <= 360, String(whole)); // six hours is the most that a job may last
  const play = all[at('The pretended iPhone plays')], sum = all[at('Pictures and summary')]; assert.deepEqual([at('What the app wrote') < at('The pretended iPhone plays'), at('The pretended iPhone plays') < at('With made-up ids')], [true, true]); assert.ok(limit(play) > 25 + 10, 'the test stops by itself after 25 minutes, and needs a few more to open and to close'); assert.match(PLAY, /longest: TimeInterval = 25 \* 60\b/);
  assert.deepEqual([...app.matchAll(/-only-testing:UltimoGongUITests(\S*)/g)].map((m) => m[1]), ['/OpeningTests', '/PlayTests'], 'each of them in its own step'); assert.match(sum, /for part in unit shop ui play; do/); assert.match(all[at('What went wrong')], /for log in [^;]*\bplay\b/);
  // What passes from one to the other by name: a letter of difference would be found out only on the Mac.
  assert.ok(play.includes('TEST_RUNNER_OATH_SHOTS=')); assert.ok(PLAY.includes('environment["OATH_SHOTS"]')); assert.ok(play.includes('/*.ask') && PLAY.includes('.ask")')); assert.ok(play.includes('"${ask%.ask}.png"') && PLAY.includes('.png")') && sum.includes('"$play"/*.png')); for (const t of [play, sum, PLAY]) assert.ok(t.includes('played.txt')); assert.ok(play.includes('[oath:play]') && REHEARSAL.includes('Logger(subsystem: "oath", category: "play")')); assert.ok(sum.includes('testPlays') && PLAY.includes('func testPlays()'));
  for (const w of ['edges', 'under the island', 'on the bar below']) { assert.ok(sum.includes(w), w); assert.ok(script.includes(`, ${w} | `), w); } const shots = [...PLAY.matchAll(/\bpicture\("([^"\\]+)"\)/g)].map((m) => m[1]); assert.equal(shots.length, 10); assert.equal(new Set(shots).size, 10); assert.equal(shots.filter((n) => n.includes('orizzontale')).length, 2); assert.ok(sum.includes('*orizzontale*.png'));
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
