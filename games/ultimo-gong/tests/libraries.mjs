// The libraries of two pretended apps, on disk as Gradle and Xcode leave them: for trying android/ci/licences.sh and tools/app_licences.mjs without the real ones, that can only be had on the machines of GitHub. All the names are made up.
// Used by libraries.test.mjs. By hand: node tests/libraries.mjs FOLDER writes them there, with a line for each of the two that says how to try it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

export const APACHE = fs.readFileSync(new URL('../../../LICENSE', import.meta.url), 'utf8').replace(/Copyright 2026 .*/, 'Copyright [yyyy] [name of copyright owner]');
export const MIT = (who) => fs.readFileSync(new URL('../web/vendor/three-LICENSE.txt', import.meta.url), 'utf8').replace(/Copyright .*/, `Copyright (c) ${who}`);
export const BSD = (who) => `Copyright ${who}\n\nRedistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:\n\n* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.\n* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.\n* Neither the name of the owner nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.\n`;
const ZLIB = 'Copyright (c) 2011 Uno Chepiacciate\n\nThis software is provided \'as-is\', without any express or implied\nwarranty. In no event will the authors be held liable for any damages arising from the use of this software.\n\n1. The origin of this software must not be misrepresented.\n2. Altered source versions must be plainly marked as such, and must not be\nmisrepresented as being the original software.\n3. This notice may not be removed or altered from any source distribution.\n';

/** An archive like a .jar: { path: text or bytes }. */
export const zip = (files) => {
  const body = [], list = []; let at = 0; for (const [f, x] of Object.entries(files)) { const n = Buffer.from(f), d = Buffer.from(x), z = zlib.deflateRawSync(d), h = Buffer.alloc(30), c = Buffer.alloc(46), sum = zlib.crc32?.(d) ?? 0; h.writeUInt32LE(0x04034b50); c.writeUInt32LE(0x02014b50); for (const [b, o] of [[h, 0], [c, 2]]) { b.writeUInt16LE(20, 4 + o); b.writeUInt16LE(8, 8 + o); b.writeUInt32LE(sum, 14 + o); b.writeUInt32LE(z.length, 18 + o); b.writeUInt32LE(d.length, 22 + o); b.writeUInt16LE(n.length, 26 + o); } c.writeUInt16LE(20, 4); c.writeUInt32LE(at, 42); body.push(h, n, z); list.push(c, n); at += 30 + n.length + z.length; }
  const mid = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50); for (const o of [8, 10]) end.writeUInt16LE(Object.keys(files).length, o); end.writeUInt32LE(mid.length, 12); end.writeUInt32LE(at, 16); return Buffer.concat([...body, mid, end]);
};
export const put = (f, x) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, x); };

export const pom = (id, more = '') => { const [g, a, v] = id.split(':'); return `<?xml version="1.0" encoding="UTF-8"?>\n<project xmlns="http://maven.apache.org/POM/4.0.0">\n  <!-- <licenses><license><name>Una nota, non una licenza</name></license></licenses> -->\n  <modelVersion>4.0.0</modelVersion>\n  <groupId>${g}</groupId><artifactId>${a}</artifactId><version>${v}</version>\n${more}\n</project>\n`; };
const LIC = (n, u) => `  <licenses>\n    <license>\n      <name>${n}</name>${u ? `\n      <url>${u}</url>` : ''}\n    </license>\n  </licenses>`, PARENT = (id) => { const [g, a, v] = id.split(':'); return `  <parent><groupId>${g}</groupId><artifactId>${a}</artifactId><version>${v}</version></parent>`; }, GOOD = LIC('The Apache Software License, Version 2.0', 'http://www.apache.org/licenses/LICENSE-2.0.txt');

/** ~/.gradle/caches/modules-2/files-2.1 of a pretended app, and what `gradlew :app:dependencies` says of it. */
export function gradle(dir) {
  const files = path.join(dir, 'files-2.1'), add = (id, ext, x) => { const [g, a, v] = id.split(':'); put(path.join(files, g, a, v, `${'0123456789abcdef'.repeat(2)}${ext.length}`, `${a}-${v}.${ext}`), x); };
  const texts = ['Prova Uno\n', APACHE, '\n', BSD('2008 Prova Due')], cut = texts.map((t) => Buffer.byteLength(t)), third = JSON.stringify({ 'Prova Uno': { start: cut[0], length: cut[1] }, 'Prova Due': { start: cut[0] + cut[1] + cut[2], length: cut[3] } });
  add('it.prova.annunci:annunci:1.7.0', 'pom', pom('it.prova.annunci:annunci:1.7.0', `  <url>https://example.com/annunci</url>\n${LIC('Android Software Development Kit License', 'https://developer.android.com/studio/terms.html')}\n  <build><plugins><plugin><configuration><licenses><license><name>Di un attrezzo, non sua</name></license></licenses></configuration></plugin></plugins></build>`));
  add('it.prova.annunci:annunci:1.7.0', 'aar', zip({ 'AndroidManifest.xml': '<manifest/>', 'classes.jar': zip({ 'it/prova/LicenseChecker.class': 'non e\' un testo', 'META-INF/LICENSE.txt': MIT('2019 Prova Tre') }), 'third_party_licenses.json': third, 'third_party_licenses.txt': texts.join('') }));
  add('it.prova.cuore:cuore-ktx:1.19.1', 'pom', pom('it.prova.cuore:cuore-ktx:1.19.1', GOOD)); add('it.prova.cuore:cuore-ktx:1.19.1', 'aar', zip({ 'AndroidManifest.xml': '<manifest/>', 'META-INF/LICENSE.txt': APACHE.replace(/\n/g, '\r\n') }));
  add('it.prova.base:foglia:2.0', 'pom', pom('it.prova.base:foglia:2.0', PARENT('it.prova.base:padre:2'))); add('it.prova.base:foglia:2.0', 'jar', zip({ 'META-INF/MANIFEST.MF': 'Manifest-Version: 1.0\n' })); add('it.prova.base:padre:2', 'pom', pom('it.prova.base:padre:2', PARENT('it.prova.base:nonno:7'))); add('it.prova.base:nonno:7', 'pom', pom('it.prova.base:nonno:7', `  <packaging>pom</packaging>\n${GOOD}`));
  add('it.prova.muta:muta:0.9', 'pom', pom('it.prova.muta:muta:0.9', '  <url>https://example.com/muta</url>')); add('it.prova.muta:muta:0.9', 'jar', zip({ 'A.class': 'a' }));
  add('it.prova.base:avviso:3.1', 'pom', pom('it.prova.base:avviso:3.1', LIC('Apache-2.0'))); add('it.prova.base:avviso:3.1', 'jar', zip({ 'META-INF/LICENSE': APACHE, 'META-INF/NOTICE': 'Prova Avviso\nCopyright 2014 Prova Quattro\n\nQuesto prodotto contiene il 100% di cose, inventate: tutte.\n', 'META-INF/services/it.prova.LicenseProvider': 'it.prova.Uno' }));
  add('it.prova.due:due:1.0', 'pom', pom('it.prova.due:due:1.0', `<packaging>pom</packaging>${GOOD}`)); add('it.prova.due:due:1.0', 'module', JSON.stringify({ variants: [{ name: 'jvm', 'available-at': { module: 'due-jvm' } }] })); add('it.prova.due:due-jvm:1.0', 'pom', pom('it.prova.due:due-jvm:1.0', GOOD)); add('it.prova.due:due-jvm:1.0', 'jar', zip({ 'B.class': 'b' }));
  add('it.prova.fuoco:fuoco-bom:35.3.0', 'pom', pom('it.prova.fuoco:fuoco-bom:35.3.0', `  <packaging>pom</packaging>\n${GOOD}`)); add('it.prova.bsd:bsd:4.0', 'pom', pom('it.prova.bsd:bsd:4.0', `  <url>https://example.com/bsd</url>\n${LIC('BSD-3-Clause', 'https://opensource.org/licenses/BSD-3-Clause')}`)); add('it.prova.bsd:bsd:4.0', 'jar', zip({ 'C.class': 'c' }));
  add('it.prova.lontana:lontana:1.0', 'pom', pom('it.prova.lontana:lontana:1.0', GOOD)); add('it.prova.rotta:rotta:1.0', 'pom', pom('it.prova.rotta:rotta:1.0', PARENT('it.prova.rotta:assente:1'))); add('it.prova.rotta:rotta:1.0', 'jar', 'non e\' un archivio, e questo si vede dalla fine che non ha');
  const tree = `
------------------------------------------------------------
Project ':app'
------------------------------------------------------------

releaseRuntimeClasspath - Resolved configuration for runtime for variant: release
+--- it.prova.annunci:annunci:1.7.0
|    +--- it.prova.base:foglia:1.5 -> 2.0
|    |    \\--- it.prova.muta:muta:{strictly 0.9} -> 0.9
|    +--- it.prova.due:due:1.0
|    |    \\--- it.prova.due:due-jvm:1.0
|    |         \\--- it.prova.base:foglia:2.0 (*)
|    \\--- it.prova.vecchia:avviso:2.0 -> it.prova.base:avviso:3.1
+--- it.prova.cuore:cuore-ktx:1.19.1
|    +--- it.prova.base:foglia:[1.0,3.0) -> 2.0 (*)
|    \\--- it.prova.cuore:cuore:1.19.1 (c)
+--- it.prova.fuoco:fuoco-bom:35.3.0
|    \\--- it.prova.bsd:bsd:4.0 (c)
+--- it.prova.bsd:bsd -> 4.0
+--- it.prova.lontana:lontana:1.0
+--- it.prova.rotta:rotta:1.0
+--- it.prova.persa:persa:1.0 FAILED
\\--- project :altro

(c) - A dependency constraint, not a dependency. The dependency affected by the constraint occurs elsewhere in the tree.
(*) - Indicates repeated occurrences of a transitive dependency subtree.
`; put(path.join(dir, 'tree.txt'), tree); return { tree, files };
}

const plist = (x) => (x === true ? '<true/>' : x === false ? '<false/>' : Array.isArray(x) ? `<array>${x.map(plist).join('\n')}</array>` : typeof x === 'object' ? `<dict>${Object.entries(x).map(([k, v]) => `<key>${k}</key>\n${plist(v)}`).join('\n')}</dict>` : `<string>${x}</string>`), PRIVACY = (x) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<!-- <true/> -->\n<plist version="1.0">\n${plist(x)}\n</plist>\n`;
const API = (k, r) => ({ NSPrivacyAccessedAPIType: `NSPrivacyAccessedAPICategory${k}`, NSPrivacyAccessedAPITypeReasons: [r] }), CORE = PRIVACY({ NSPrivacyTracking: false, NSPrivacyTrackingDomains: [], NSPrivacyCollectedDataTypes: [], NSPrivacyAccessedAPITypes: [API('UserDefaults', 'CA92.1')] }), ADS = PRIVACY({ NSPrivacyTracking: true, NSPrivacyTrackingDomains: ['annunci.example.com'], NSPrivacyCollectedDataTypes: [{ NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeDeviceID', NSPrivacyCollectedDataTypeLinked: true, NSPrivacyCollectedDataTypeTracking: true, NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeThirdPartyAdvertising'] }], NSPrivacyAccessedAPITypes: [] });

/** SourcePackages of a pretended app, the log of its build and what has come out. */
export function xcode(dir) {
  const P = path.join(dir, 'packages'), add = (f, x) => put(path.join(P, f), x), C = '/Users/runner/work/_temp/packages', O = '/Users/runner/work/_temp/build/Build/Intermediates.noindex';
  add('checkouts/fuoco-ios-sdk/LICENSE', APACHE); add('checkouts/fuoco-ios-sdk/Cuore/Sources/A.m', '// a'); add('checkouts/fuoco-ios-sdk/Cuore/Sources/Resources/PrivacyInfo.xcprivacy', CORE); add('checkouts/fuoco-ios-sdk/Archivio/terzi/LICENSE', BSD('2016 Prova Cinque')); add('checkouts/fuoco-ios-sdk/Archivio/terzi/b.cc', '// b'); add('checkouts/fuoco-ios-sdk/Archivio/PrivacyInfo.xcprivacy', PRIVACY({ NSPrivacyTracking: false }));
  add('checkouts/Attrezzi/LICENSE', `${APACHE}\n\n====\n\n${MIT('2017 Prova Sei')}`); add('checkouts/Attrezzi/Rete/LICENSE', BSD('2018 Prova Sette')); add('checkouts/Attrezzi/Rete/r.m', '// r'); add('checkouts/Attrezzi/Mai/LICENSE', BSD('2018 Mai Usata')); add('checkouts/Attrezzi/Mai/m.m', '// m'); add('checkouts/nanopb/LICENSE.txt', ZLIB); add('checkouts/nanopb/pb.h', '// h'); add('checkouts/nanopb/pb.c', '// c');
  add('checkouts/di-troppo/LICENSE', APACHE); add('checkouts/di-troppo/x.swift', '// x'); add('checkouts/di-troppo/PrivacyInfo.xcprivacy', CORE); add('checkouts/senza-carta/s.swift', '// s'); add('checkouts/annunci/LICENSE', 'Condizioni di Prova Annunci\n\nLe legge chi vuole.\n'); add('checkouts/annunci/Package.swift', '// p'); add('artifacts/annunci/Annunci/Annunci.xcframework/ios-arm64/Annunci.framework/PrivacyInfo.xcprivacy', ADS); add('artifacts/annunci/Annunci/Annunci.xcframework/ios-arm64_x86_64-simulator/Annunci.framework/PrivacyInfo.xcprivacy', ADS); add('artifacts/annunci/Annunci/Annunci.xcframework/Info.plist', PRIVACY({}));
  const dep = (n, v) => ({ packageRef: { identity: n.toLowerCase(), kind: 'remoteSourceControl', location: `https://github.com/prova/${n}.git`, name: n }, state: { checkoutState: { revision: 'f'.repeat(40), version: v }, name: 'sourceControlCheckout' }, subpath: n }); add('workspace-state.json', JSON.stringify({ object: { artifacts: [{ packageRef: { identity: 'annunci' }, targetName: 'Annunci' }], dependencies: [dep('fuoco-ios-sdk', '13.4.0'), dep('Attrezzi', '8.1.0'), dep('nanopb', '2.30910.0'), dep('di-troppo', '1.2.3'), dep('senza-carta', '0.1.0'), dep('annunci', '13.13.1')] }, version: 7 }));
  const log = [`CompileC ${O}/Fuoco.build/Debug-iphonesimulator/Cuore.build/Objects-normal/x86_64/A.o ${C}/checkouts/fuoco-ios-sdk/Cuore/Sources/A.m normal x86_64 objective-c com.apple.compilers.llvm.clang.1_0.compiler (in target 'Cuore' from project 'Fuoco')`, '    cd /Users/runner/work/giochi/ios', `    clang -x objective-c -I${C}/checkouts/di-troppo/include -c ${C}/checkouts/fuoco-ios-sdk/Cuore/Sources/A.m`, `CompileC ${O}/r.o ${C}/checkouts/Attrezzi/Rete/r.m normal x86_64 objective-c`, `CompileC ${O}/pb.o ${C}/checkouts/nanopb/pb.c normal x86_64 c`, `SwiftCompile normal x86_64 Compiling\\ s.swift ${C}/checkouts/senza-carta/s.swift (in target 'Senza' from project 'Senza')`, `ProcessXCFramework ${C}/artifacts/annunci/Annunci/Annunci.xcframework ${O}/Annunci.framework ios simulator`].join('\n');
  put(path.join(dir, 'build.log'), `${log}\n`); const app = path.join(dir, 'Products/Debug-iphonesimulator/Prova.app'); put(path.join(app, 'Fuoco_Cuore.bundle/PrivacyInfo.xcprivacy'), CORE); put(path.join(app, 'Frameworks/Annunci.framework/PrivacyInfo.xcprivacy'), ADS); put(path.join(app, 'PrivacyInfo.xcprivacy'), PRIVACY({ NSPrivacyTracking: false, NSPrivacyAccessedAPITypes: [API('FileTimestamp', 'C617.1')] }));
  return { packs: P, log, made: path.join(dir, 'Products') };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || 'pretended'), tool = 'node tools/app_licences.mjs'; gradle(path.join(dir, 'android')); xcode(path.join(dir, 'ios'));
  console.log(`${tool} android ${dir}/android/tree.txt ${dir}/android/files-2.1 ${dir}/out-android\n${tool} ios ${dir}/ios/packages ${dir}/ios/build.log ${dir}/ios/Products ${dir}/out-ios`);
}
