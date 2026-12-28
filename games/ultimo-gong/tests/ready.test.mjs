// tools/ready.mjs: it says what is missing for the shops, never that all is well while it is not, and it takes no test number of Google for a real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { missing, UNSEEN } from '../tools/ready.mjs';

const N = '1234567890123456', FULL = {
  'web/src/owner.js': "export const OWNER = {\n  name: 'Nome di prova',\n  email: 'prova@esempio.it',\n  address: 'Via di prova 1',\n  phone: '000',\n  vat: 'P. IVA di prova',\n  published: '2027-01-31',\n  answer: '5',\n  notice: '60',\n  stats: '14',\n  books: '10',\n  checked: 'yes',\n  site: 'https://gioco.esempio.it/',\n  policy: 'https://esempio.it/privacy.html',\n  terms: 'https://esempio.it/termini.html',\n  support: 'https://esempio.it/aiuto',\n};", 'web/src/netcfg.js': "export const SERVER = 'wss://server.esempio.it';\nexport const ACCOUNTS = true;",
  'server/legale/privacy.html': 'Oath of the Ring, Nome di prova', 'server/legale/termini.html': 'Oath of the Ring, prova@esempio.it', 'server/legale/app-ads.txt': `# x\ngoogle.com, pub-${N}, DIRECT, f08c47fec0942fa0\n`, 'ios/Config/App.xcconfig': '// the owner\nOATH_BUNDLE_ID = it.esempio.oath\nDEVELOPMENT_TEAM = ABCDE12345\n', 'ios/Config/Release.xcconfig': `#include "App.xcconfig"\nOATH_ADMOB_APP = ca-app-pub-${N}~1111111111\nOATH_AD_INTER = ca-app-pub-${N}/2222222222\nOATH_AD_REWARD = ca-app-pub-${N}/3333333333\nOATH_AD_BANNER =\n`, 'ios/UltimoGong/GoogleService-Info.plist': 'x',
  'android/gradle.properties': `oath.applicationId=it.esempio.oath\noath.admob.app=ca-app-pub-${N}~4444444444\noath.admob.inter=ca-app-pub-${N}/5555555555\noath.admob.reward=ca-app-pub-${N}/6666666666\noath.admob.banner=no\n`, 'android/app/google-services.json': '{}', 'android/keystore.properties': 'storeFile=a\nstorePassword=b\nkeyAlias=c\nkeyPassword=d\n',
  'server/wrangler.toml': 'name = "x"\n[vars]\nAPPLE_BUNDLE = "it.esempio.oath"\nAPPLE_APP_ID = "1234567890"\nAPPLE_ISSUER = "u"\nAPPLE_KEY_ID = "k" # public\nGOOGLE_PACKAGE = "it.esempio.oath"\nGOOGLE_PUSH_AUDIENCE = "a"\nGOOGLE_PUSH_EMAIL = "e"\nADMOB_UNITS = "3333333333,6666666666"\n',
}, look = (more = {}) => { const f = { ...FULL, ...more }; return missing((p) => f[p] ?? null).map((x) => x.join(' | ')); }, swap = (f, a, b) => ({ [f]: FULL[f].replace(a, b) });

test('with everything in its place nothing is missing; with nothing, every thing is said once, with where it goes', () => {
  assert.deepEqual(look(), []); const l = missing(() => null); assert.ok(l.length > 10); assert.equal(new Set(l.map((x) => x[1])).size, l.length - 1, 'the two pages are made by the same tool'); for (const [what, where] of [...l, ...UNSEEN]) assert.ok(what && where && !/undefined|null|—|–/.test(what + where));
});

test('one thing at a time: the line that comes out is that one', () => {
  for (const [more, want] of [[swap('web/src/owner.js', "name: 'Nome di prova'", "name: ''"), /owner\.js, name/], [swap('web/src/owner.js', 'https://esempio.it/aiuto', 'http://esempio.it'), /owner\.js, support/], [swap('web/src/netcfg.js', 'wss://server.esempio.it', ''), /SERVER/], [swap('web/src/netcfg.js', 'ACCOUNTS = true', 'ACCOUNTS = false'), /ACCOUNTS/], [swap('ios/Config/App.xcconfig', 'it.esempio.oath', 'com.example.ultimogong'), /OATH_BUNDLE_ID/], [swap('ios/Config/App.xcconfig', 'ABCDE12345', ''), /DEVELOPMENT_TEAM/], [{ 'ios/UltimoGong/GoogleService-Info.plist': null }, /GoogleService/],
    [swap('android/gradle.properties', `ca-app-pub-${N}~4444444444`, 'boh'), /oath\.admob\.app/], [swap('android/keystore.properties', 'keyPassword=d', 'keyPassword='), /keystore/], [swap('server/wrangler.toml', '1234567890', ''), /APPLE_APP_ID/], [swap('server/wrangler.toml', ',6666666666', ''), /ADMOB_UNITS/], [swap('server/legale/privacy.html', 'Nome di prova', 'un altro'), /make_legal/], [swap('web/src/owner.js', "stats: '14'", "stats: 'boh'"), /owner\.js, stats/], [swap('web/src/owner.js', "checked: 'yes'", "checked: ''"), /bozza.*checked/], [swap('server/legale/app-ads.txt', N, '[DA COMPLETARE: il numero]'), /app-ads/], [swap('server/wrangler.toml', '[vars]', '[vars]\nSANDBOX = "1"'), /SANDBOX/]]) assert.ok(look(more).some((x) => want.test(x)), `${want}: ${look(more)}`);
});

test('the numbers that Google gives for trying are never taken for real ones', () => { for (const [f, a, b] of [['ios/Config/Release.xcconfig', `${N}/2222222222`, '3940256099942544/4411468910'], ['ios/Config/Release.xcconfig', 'OATH_AD_BANNER =', 'OATH_AD_BANNER = ca-app-pub-3940256099942544/2435281174'], ['android/gradle.properties', `${N}~4444444444`, '3940256099942544~3347511713']]) { const l = look(swap(f, a, b)); assert.equal(l.length, 1, String(l)); assert.match(l[0], /di prova di Google/); } });

test('today something is missing: it says so and ends with 1', () => { const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/ready.mjs', import.meta.url))], { encoding: 'utf8' }); assert.equal(r.status, missing().length ? 1 : 0); assert.equal(r.stdout.split('\n').filter((x) => x.startsWith('- ')).length, missing().length + UNSEEN.length); });
