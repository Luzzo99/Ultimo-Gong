// What the libraries inside the two apps say of their licences. Only the machines of GitHub have them on disk: there this program reads them after the app is built (android/ci/licences.sh, .github/workflows/oath-ios.yml) and says what it has read in notices,
// that anybody can see. Here it takes it back from the notices into android/licences.json and ios/licences.json, and writes with it the page «Crediti e licenze» (web/src/licences.js). Nobody guesses: what a library does not say stays «not said» until somebody has asked whoever made it, and has written it there under "by".
// Usage, there: node tools/app_licences.mjs android TREE FILES OUT   or   ios PACKAGES BUILD_LOG PRODUCTS OUT
// Usage, here: node tools/app_licences.mjs read ANNOTATIONS.json...   (what the API of GitHub answers to check-runs/NUMBER/annotations?per_page=100), then   node tools/app_licences.mjs page   and   node tools/make_sw.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const ROOT = new URL('../', import.meta.url), PAGE = new URL('web/src/licences.js', ROOT), APACHE = 'fonts/LICENSE-ultra.txt', NAME = { android: 'Android', ios: 'iPhone' };
/** Where what the machines have said is kept, and the texts that the page takes from it. */
export const KEPT = { android: 'android/licences.json', ios: 'ios/licences.json' }, NOTES = { android: 'assets/LICENSES-android.txt', ios: 'assets/LICENSES-ios.txt' };
const read = (f) => { try { return fs.readFileSync(f); } catch { return null; } }, text = (f) => read(f)?.toString('utf8') ?? '', sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16), some = (l) => [...new Set(l.filter(Boolean))];
const walk = (dir, at = '') => { let l = []; try { l = fs.readdirSync(path.join(dir, at), { withFileTypes: true }); } catch { /* it is not there */ } return l.filter((d) => d.name !== '.git').sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((d) => (d.isDirectory() ? walk(dir, `${at}${d.name}/`) : d.isFile() ? [at + d.name] : [])); };

/** The libraries that the project itself asks for, with the version that is written in its build files. */
export const asked = {
  android() {
    const toml = text(new URL('android/gradle/libs.versions.toml', ROOT)), v = Object.fromEntries([...toml.matchAll(/^(\w+) = "([^"]+)"$/gm)].map((m) => m.slice(1))), lib = Object.fromEntries([...toml.matchAll(/^([\w-]+) = \{ module = "([^"]+)"(?:, version\.ref = "(\w+)")? \}$/gm)].map(([, k, m, r]) => [k.replaceAll('-', '.'), [m, v[r] || '']]));
    const l = [...text(new URL('android/app/build.gradle.kts', ROOT)).matchAll(/(?<![A-Za-z])implementation\((?:platform\()?libs\.([\w.]+)\)/g)].map((m) => lib[m[1]]).filter(Boolean), bom = l.find(([m]) => m.endsWith('-bom')); return l.filter((x) => x !== bom).map(([m, n]) => `${m} ${n || `(firebase-bom ${bom[1]})`}`).sort();
  },
  ios: () => [...text(new URL('ios/UltimoGong.xcodeproj/project.pbxproj', ROOT)).matchAll(/repositoryURL = "[^"]*\/([^/"]+)\.git";\s*requirement = \{\s*kind = \w+;\s*minimumVersion = ([\d.]+);/g)].map((m) => `${m[1]} ${m[2]}`).sort(),
};

// ---- whose words they are ----
const bare = (t) => t.toLowerCase().replaceAll('https:', 'http:').replace(/[^a-z0-9]+/g, ''), END = 'END OF TERMS AND CONDITIONS';
/** The text of the Apache License that is in the game: its terms, and the page on how to apply it with nobody's name in it. */
const TERMS = (() => { const [a, b] = text(new URL(`web/${APACHE}`, ROOT)).split(END); return [bare(a + END), bare(b.replace(/Copyright \(c\) 2010 by .*/, 'Copyright [yyyy] [name of copyright owner]'))]; })();
/** Is it the Apache License and nothing else? Then the game has it already. With the name of an author, or anything more, it is not. */
export const apache = (t) => { const [before, after, more] = bare(t).split(TERMS[0]); return before === '' && more === undefined && (after === '' || after === TERMS[1]); };
const SIGNS = [['Apache License 2.0', /Apache License,? Version 2\.0, January 2004/i], ['MIT', /Permission is hereby granted, free of charge, to any person obtaining a copy of this software and(?:\/or)? associated documentation files/i], ['ISC', /Permission to use, copy, modify, and(?:\/or)? distribute this software for any purpose with or without fee/i], ['zlib', /This software is provided .as-is., without any express or implied warranty/i], ['MPL 2.0', /Mozilla Public License,? Version 2\.0/i], ['EPL 2.0', /Eclipse Public License - v ?2\.0/i], ['LGPL 2.1', /GNU LESSER GENERAL PUBLIC LICENSE Version 2\.1/i], ['LGPL 3', /GNU LESSER GENERAL PUBLIC LICENSE Version 3/i], ['GPL 2', /GNU GENERAL PUBLIC LICENSE Version 2/i], ['GPL 3', /GNU GENERAL PUBLIC LICENSE Version 3/i], ['SIL Open Font License 1.1', /SIL OPEN FONT LICENSE Version 1\.1/i], ['Android Software Development Kit License', /Android Software Development Kit License Agreement/i], ['CC0 1.0', /CC0 1\.0 Universal/i]];
/** The licences that a text is, or holds, from the words that only they have, wherever its lines are broken. None: nobody here knows it, and its first line speaks. */
export const kinds = (t) => { t = t.replace(/\s+/g, ' '); return some([...SIGNS.filter(([, r]) => r.test(t)).map(([k]) => k), ...t.split(/(?=Redistribution and use in source and binary forms)/i).slice(1).map((x) => { x = x.slice(0, 2400); return /advertising materials/i.test(x) ? 'BSD 4-Clause' : /Neither the names?/i.test(x) ? 'BSD 3-Clause' : 'BSD 2-Clause'; })]); };
const tidy = (t) => t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/[ \t\f]+$/gm, '').replace(/^\n+|\n+$/g, ''), first = (t) => { const l = t.split('\n').map((x) => x.trim()).filter(Boolean); return (l.find((x) => !/^(?:copyright|\(c\)|©|all rights reserved)/i.test(x)) || l[0] || '').slice(0, 110); };
const PAPER = /(?:^|\/)(?:[^/]*licen[sc]e[^/]*|notice[^/]*|copying[^/]*|copyright[^/]*|AL2\.0|LGPL2\.1|licen[sc]es?\/.*[^/])$/i, OTHER = /\.(?:class|java|kts?|mm?|h|hpp|cc?|cpp|swift|js|ts|py|rb|sh|gradle|png|svg|xml|bin|dex|so|pb|proto|properties|dart|go|bzl|cmake|ya?ml|kotlin_\w+)$|(?:^|\/)META-INF\/services\//i;
/** One text about whose something is, kept once whoever brings it: [file, bytes, fingerprint, the licences in it]. */
const paper = (f, b, texts) => { const t = tidy(b.toString('utf8')), id = sha(b), k = kinds(t), only = apache(t); if (!only && t) texts[id] = t; return [f, b.length, id, only ? 'Apache License 2.0' : k.length ? `${k.join(', ')}${k[0] === 'Apache License 2.0' ? ', with more' : ''}` : '']; };
const named = (k) => k.split(', ').filter((n) => n !== 'with more').map((n) => [n, '']);
/** The same for a file with many texts one after the other, that has beside it a list of where each begins: so do the libraries of Google (third_party_licenses.txt and .json). */
const bound = (f, b, list, texts) => Object.entries(JSON.parse(list)).map(([who, x]) => paper(`${f}#${who}`, b.subarray(x.start, x.start + x.length), texts));

/** The files of a .jar or of an .aar, and those of the jars that are inside it: [path, () => bytes]. */
export function unzip(b, at = '') {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('it is not an archive'); const out = [];
  for (let n = b.readUInt16LE(e + 10), p = b.readUInt32LE(e + 16); n--;) {
    const packed = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), l = b.readUInt16LE(p + 28), from = b.readUInt32LE(p + 42), f = b.toString('utf8', p + 46, p + 46 + l), open = () => { const s = from + 30 + b.readUInt16LE(from + 26) + b.readUInt16LE(from + 28), d = b.subarray(s, s + size); return packed ? zlib.inflateRawSync(d) : d; };
    p += 46 + l + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32); if (f.endsWith('/')) continue; out.push([at + f, open]); if (f.endsWith('.jar')) out.push(...unzip(open(), `${at}${f}!/`));
  }
  return out;
}
/** What is written about whose it is, among those files. */
const papers = (files, texts) => files.filter(([f]) => PAPER.test(f) && !OTHER.test(f) && !/third_party_licen[sc]es\.json$/i.test(f)).flatMap(([f, open]) => { const b = open(), list = /third_party_licen[sc]es\.txt$/i.test(f) && files.find(([x]) => x === f.replace(/txt$/, 'json')); if (b.includes(0)) return []; try { const l = list ? bound(f, b, list[1]().toString('utf8'), texts) : []; if (l.length) return l; } catch { /* a list that cannot be read: the text whole, then */ } return [paper(f, b, texts)]; });

// ---- the app for Android ----
/** What Gradle says is in the app: { 'group:name': the version that wins }, and what it could not find. After an arrow there is what a thing has become; a line with (c) is only a wish about the version of another one. */
export function tree(t) {
  const won = {}, lost = []; for (const l of t.split('\n')) {
    const [, what, more] = /^(?:[|\s]\s{4})*[+\\]--- (.+?)((?: \([*cn]\)| FAILED)*)\s*$/.exec(l) || []; if (!what || more.includes('(c)') || what.startsWith('project ')) continue; const [from, to = ''] = what.split(' -> '), [g, a, v = ''] = from.split(':'), w = to.split(':'); if (to.startsWith('project ')) continue;
    if (more.includes('FAILED') || !(to || v)) lost.push(what); else if (w.length === 3) won[`${w[0]}:${w[1]}`] = w[2]; else won[`${g}:${a}`] = to || v;
  } return { won, lost: some(lost) };
}
const clean = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/<(build|profiles|reporting|dependencies|dependencyManagement)>[\s\S]*?<\/\1>/g, ''), tag = (t, k) => (new RegExp(`<${k}(?:\\s[^>]*)?>([\\s\\S]*?)</${k}>`).exec(t)?.[1] || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(lt|gt|quot|apos|amp|#13);/g, (_, k2) => ({ lt: '<', gt: '>', quot: '"', apos: '’', amp: '&' })[k2] || '').replace(/\s+/g, ' ').trim();
/** Everything the app of the shop carries. said: the tree of Gradle; files: the folder where it keeps what it has downloaded (files-2.1); ask(path): a file of the repositories that is not there, or ''. */
export function android(said, files, ask = () => '') {
  const { won, lost } = tree(said), texts = {}, odd = lost.map((l) => `Gradle has not found ${l}`), libs = []; if (!Object.keys(won).length) odd.push('Gradle has named no library');
  const here = (g, a, v) => walk(path.join(files, g, a, v)), pom = (g, a, v) => { const f = here(g, a, v).find((x) => x.endsWith('.pom')); return f ? text(path.join(files, g, a, v, f)) : ask(`${g.replaceAll('.', '/')}/${a}/${v}/${a}-${v}.pom`); };
  for (const [ga, v] of Object.entries(won).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const [g, a] = ga.split(':'), id = `${ga} ${v}`, all = here(g, a, v), own = clean(pom(g, a, v)), packs = all.filter((f) => /\.(aar|jar)$/.test(f) && !/-(sources|javadoc)\.jar$/.test(f)), m = all.find((f) => f.endsWith('.module')), x = { id, in: true, lic: [], got: [] };
    if (!own) odd.push(`${id}: its .pom is not there`); const home = (p) => tag(p.replace(/<(licenses|parent|scm|developers|organization|issueManagement)>[\s\S]*?<\/\1>/g, ''), 'url');
    for (let p = own, who = '', k = 0; p && k < 9; k++) { // the licence of a library that says none is the one of its parent, and so its address
      if (!x.home && home(p)) x.home = home(p);
      x.lic = [...tag(p, 'licenses').matchAll(/<license(?:\s[^>]*)?>[\s\S]*?<\/license>/g)].map(([l]) => [tag(l, 'name'), tag(l, 'url')]).filter(([n, u]) => n || u); if (x.lic.length) { if (who) x.from = who; break; }
      const up = tag(p, 'parent'), at = ['groupId', 'artifactId', 'version'].map((t) => tag(up, t)); if (!up) break; who = at.join(':'); p = clean(pom(...at)); if (!p) odd.push(`${id}: the .pom of its parent ${who} is not there`);
    }
    for (const f of packs) try { x.got.push(...papers(unzip(read(path.join(files, g, a, v, f))), texts)); } catch (e) { odd.push(`${id}: ${path.basename(f)} cannot be opened (${e.message})`); }
    if (!packs.length) { x.is = /<relocation>/.test(own) || (m && /"available-at"/.test(text(path.join(files, g, a, v, m)))) ? 'only the name of another' : /<packaging>\s*pom\s*</.test(own) ? 'a list of versions' : ''; if (x.is) x.in = false; else { delete x.is; odd.push(`${id}: its archive is not there, and what is inside it has not been read`); } }
    const mine = x.got.find(([f, , , k]) => k && /^(?:META-INF\/)?(?:licen[sc]e|copying)[^/]*$/i.test(f)); if (!x.lic.length && mine) { x.lic = named(mine[3]); x.from = `its file ${mine[0]}`; }
    if (!x.got.length) delete x.got; libs.push(x);
  }
  return { of: 'android', asked: asked.android(), libs, texts, odd };
}

// ---- the app for iPhone ----
/** A list of properties of Apple, written as text. */
export const plist = (t) => {
  const s = [...t.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)(dict|array|key|string|true|false|integer|real|date|data)\b[^>]*?(\/?)>([^<]*)/g)]; let i = 0;
  const next = () => { const [, , k, alone, v] = s[i++]; if (k === 'true' || k === 'false') return k === 'true'; const all = k === 'array' ? [] : k === 'dict' ? {} : v.trim(); if (alone) return all; while (typeof all !== 'string' && !s[i][1]) if (k === 'array') all.push(next()); else { const n = s[i][4].trim(); i += 2; all[n] = next(); } i++; return all; }; return next();
};
/** What a PrivacyInfo.xcprivacy declares, in one line. */
export const declared = (p) => { const s = (x) => `${x}`.replace(/^NSPrivacy(?:CollectedDataType|AccessedAPICategory)(?:Purpose)?/, ''); return [`tracking ${p.NSPrivacyTracking ? 'YES' : 'no'}`, (p.NSPrivacyTrackingDomains || []).length ? `domains ${p.NSPrivacyTrackingDomains.join(' ')}` : '', `data: ${(p.NSPrivacyCollectedDataTypes || []).map((d) => `${s(d.NSPrivacyCollectedDataType)} (${[d.NSPrivacyCollectedDataTypeLinked && 'linked', d.NSPrivacyCollectedDataTypeTracking && 'TRACKING', ...(d.NSPrivacyCollectedDataTypePurposes || []).map(s)].filter(Boolean).join(' ')})`).join(', ') || 'none'}`, `reasons: ${(p.NSPrivacyAccessedAPITypes || []).map((d) => `${s(d.NSPrivacyAccessedAPIType)} ${(d.NSPrivacyAccessedAPITypeReasons || []).join(' ')}`).join(', ') || 'none'}`].filter(Boolean).join('; '); };
/** Every package that Xcode has downloaded. packs: the folder with checkouts/ and artifacts/; log: what xcodebuild has said, for knowing which of them it has really put in the app; made: the folder of what has come out. */
export function ios(packs, log, made) {
  const texts = {}, odd = [], libs = [], privacy = [], used = some([...log.matchAll(/^(?:CompileC|SwiftCompile|ProcessXCFramework|CpResource|CopyPlistFile|CopyPNGFile) .*$/gm)].flatMap(([l]) => [...l.matchAll(/\/((?:checkouts|artifacts)\/[^\s]+)/g)].map((m) => m[1]))), low = (s) => s.toLowerCase(), all = { checkouts: walk(path.join(packs, 'checkouts')), artifacts: walk(path.join(packs, 'artifacts')) };
  let state = {}; try { state = JSON.parse(text(path.join(packs, 'workspace-state.json'))).object || {}; } catch { odd.push('workspace-state.json is not there: the versions are not known'); } if (!used.length) odd.push('the log of the build names no package: which ones are in the app is not known, and all those that were downloaded are counted as if they were');
  const about = (f, b) => { try { return declared(plist(b.subarray(0, 6).toString() === 'bplist' ? execFileSync('plutil', ['-convert', 'xml1', '-o', '-', f]).toString() : b.toString('utf8'))); } catch (e) { odd.push(`${f}: it cannot be read (${`${e.message}`.slice(0, 80)})`); return ''; } }, inside = {}; for (const f of walk(made).filter((x) => /\.app\/.*PrivacyInfo\.xcprivacy$/.test(x))) (inside[about(path.join(made, f), read(path.join(made, f)))] ??= []).push(f.replace(/^.*?\.app\//, ''));
  const names = some([...fs.existsSync(path.join(packs, 'checkouts')) ? fs.readdirSync(path.join(packs, 'checkouts')) : [], ...(state.artifacts || []).map((a) => a.packageRef?.identity), ...all.artifacts.map((f) => f.split('/')[0])]).filter((n, i, l) => l.findIndex((x) => low(x) === low(n)) === i && n !== 'extract' && !n.startsWith('.')); if (!names.length) odd.push('there is no package');
  for (const n of names.sort((a, b) => (low(a) < low(b) ? -1 : 1))) {
    const dep = (state.dependencies || []).find((d) => low(d.subpath || '') === low(n) || low(d.packageRef?.identity || '') === low(n)), v = dep?.state?.checkoutState?.version || dep?.state?.version || '', mine = Object.entries(all).flatMap(([k, l]) => l.filter((f) => low(f.split('/')[0]) === low(n)).map((f) => `${k}/${f}`)), hot = used.filter((f) => low(f.split('/')[1]) === low(n)), x = { id: `${n} ${v || '(version not said)'}`, in: hot.length > 0 || !used.length, lic: [], got: [] }; if (dep?.packageRef?.location) x.home = dep.packageRef.location;
    const bin = some(mine.map((f) => /^artifacts\/[^/]+\/(?:.*\/)?([^/]+)\.xcframework\//.exec(f)?.[1])); if (bin.length) x.is = `already compiled: ${bin.join(', ')}`; const near = (f) => { const d = f.replace(/[^/]*$/, ''); return f.split('/').length < 4 || hot.some((h) => h.startsWith(d) || f.startsWith(`${h}/`)); }; // a text deeper down counts for what is beside it: it is in the app if that is
    for (const f of mine.filter((m) => PAPER.test(m) && !OTHER.test(m) && near(m))) { const b = read(path.join(packs, f)); if (!b.includes(0) && !x.got.some((o) => o[2] === sha(b))) x.got.push(paper(f.split('/').slice(f.startsWith('artifacts/') ? 0 : 2).join('/'), b, texts)); }
    const whole = x.got.find(([f]) => !f.includes('/') && /licen[sc]e|copying/i.test(f)); if (whole) x.lic = whole[3] ? named(whole[3]) : [[first(texts[whole[2]] || ''), '']]; else odd.push(`${n}: it has no LICENSE`); if (!x.got.length) delete x.got; libs.push(x);
    for (const f of mine.filter((m) => m.endsWith('PrivacyInfo.xcprivacy'))) { const say = about(path.join(packs, f), read(path.join(packs, f))); if (say && !privacy.some((p) => p[0] === n && p[2] === say)) privacy.push([n, f.split('/').slice(2).join('/'), say, x.in && !!inside[say]]); }
  }
  return { of: 'ios', asked: asked.ios(), libs, texts, privacy, inside: Object.entries(inside).filter(([say]) => say), odd };
}

// ---- how it is said ----
const UNSAID = 'not said', lic = (l) => l.lic.map(([n, u]) => `${n}${u ? ` <${u}>` : ''}`).join(' + ') || UNSAID, group = (l, key) => { const by = new Map(); for (const x of l) by.set(key(x), [...(by.get(key(x)) || []), x]); return [...by].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)); };
const wrap = (head, l) => { const out = []; for (const x of l) if (out.length && out.at(-1).length + x.length < 700) out[out.length - 1] += `, ${x}`; else out.push(`  ${x}`); return [head, ...out]; };
/** For whoever reads: each licence with the libraries that have it, then the texts that are inside them, each once. whole: with the texts too, for the file. */
export function told(r, whole) {
  const app = r.libs.filter((l) => l.in), out = r.libs.filter((l) => !l.in), t = new Map(); for (const l of app) for (const [f, n, id, k] of l.got || []) t.set(id, { n, k, at: [...(t.get(id)?.at || []), [l.id, f]] });
  return [`${app.length} libraries in the app for ${NAME[r.of]}; without a licence that they say: ${app.filter((l) => !l.lic.length).length}`, ...group(app, lic).flatMap(([k, l]) => wrap(`# ${k}: ${l.length}`, l.map((x) => x.id + (x.from ? ` (from ${x.from})` : '') + (x.is ? ` (${x.is})` : '')))),
    ...(t.size ? [`# Texts inside them: ${t.size}`] : []), ...[...t].flatMap(([id, x]) => wrap(`${some(x.at.map(([, f]) => f.replace(/^.*[/#]/, ''))).slice(0, 3).join(', ')}, ${x.n} bytes, sha256 ${id}: ${x.k || 'not known'}${r.texts[id] && !x.k ? `, «${first(r.texts[id])}»` : ''}`, whole ? x.at.map((a) => a.join(' ')) : some(x.at.map(([l]) => l)))),
    ...(out.length ? wrap(`# Named, but not in the app: ${out.length}`, out.map((l) => l.id + (l.is ? ` (${l.is})` : ''))) : []), ...(r.privacy?.length ? ['# Privacy manifests of the packages', ...r.privacy.map(([n, f, say, on]) => `  ${on ? 'in the app' : 'not in the app'}: ${n} ${f}: ${say}`)] : []), ...(r.inside?.length ? ['# Privacy manifests in the app', ...r.inside.map(([say, l]) => `  ${l.join(', ')}: ${say}`)] : []),
    ...(whole ? Object.entries(r.texts).flatMap(([id, x]) => ['', `======== ${id}: ${t.get(id)?.at.map((a) => a.join(' ')).join(', ') || 'not in the app'}`, x]) : [])];
}
const EACH = 4000, STEP = 10, READ = 5, esc = (t) => t.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A'), title = (t) => esc(t).replaceAll(':', '%3A').replaceAll(',', '%2C'), notice = (t, m, how = 'notice') => `::${how} title=${title(t)}::${esc(m)}`;
const pack = (r) => zlib.brotliCompressSync(Buffer.from(JSON.stringify(r)), { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } });
/** Is it what is kept already? The things that went wrong this time and what somebody has added by hand do not count, and a text is known by its fingerprint. */
const same = (a, b) => { const s = ({ odd, by, texts, ...r }) => JSON.stringify(r); return !!a && !!b && s(a) === s(b); };
/** The lines for GitHub, steps times ten: it keeps no more than ten notices for each step of a job, and of each the first 4096 letters (the source of its runner, ExecutionContext.cs). First what a person reads, in no more than READ of them, then everything, packed, for read below, without the texts that are kept already. If it is all kept, one line is enough. */
export function notices(r, old = null, steps = 3) {
  const N = `Libraries in the app for ${NAME[r.of]}`, app = r.libs.filter((l) => l.in), warn = r.odd.length ? [notice(`${N}, what was not found`, r.odd.join('\n').slice(0, EACH), 'warning')] : []; if (!app.length) return warn; const as = same(r, old), more = Object.keys(r.texts).filter((k) => !old?.texts[k]), only = (l) => ({ ...r, texts: Object.fromEntries(l.map((k) => [k, r.texts[k]])) }); if (as && !more.length) return [...warn, notice(N, `${app.length}, with the licences that are written in ${KEPT[r.of]}: nothing has changed`)];
  if (old && !as) { const s = JSON.stringify, ids = (x, on) => Object.fromEntries(x.libs.filter((l) => l.in === on).map((l) => [l.id, s(l)])), was = ids(old, true), now = ids(r, true), a = Object.keys(was), b = Object.keys(now), all = (l) => l.join(', ') || 'none', rest = [['what the build asks for', (x) => x.asked], ['what is named and is not in the app', (x) => ids(x, false)], ['the privacy manifests', (x) => [x.privacy, x.inside]]].filter(([, f]) => s(f(r)) !== s(f(old))).map(([w]) => w);
    warn.push(notice(`${N}, they have changed`, `${KEPT[r.of]} has to be taken again, and the page with it (tools/app_licences.mjs). New: ${all(b.filter((x) => !was[x]))}. Gone: ${all(a.filter((x) => !now[x]))}. The same, but they say something else: ${all(b.filter((x) => was[x] && was[x] !== now[x]))}. Besides these: ${all(rest)}`.slice(0, EACH), 'warning')); }
  const lines = []; for (const l of as ? [`${KEPT[r.of]} has these ${app.length} libraries already. What follows is only the texts that it lacks: ${more.length}`] : told(r)) if (lines.length && lines.at(-1).length + l.length < EACH) lines[lines.length - 1] += `\n${l}`; else lines.push(l.slice(0, EACH)); if (lines.length > READ) lines.splice(READ - 1, Infinity, '… there is more: it is in the file of the run, and in what follows, packed');
  const by = [...more].sort((a, b) => r.texts[b].length - r.texts[a].length), say = (k) => pack(only(by.slice(k))).toString('base64'), n = (t) => Math.ceil(t.length / EACH), room = steps * STEP - warn.length - lines.length - 1; let s = say(0), out = 0; if (n(s) > room) { let most = by.length; out = 1; while (out < most) { const k = (out + most) >> 1; if (n(say(k)) > room) out = k + 1; else most = k; } s = say(out); } // the longest texts stay out first, as few as can be (found by halves, because packing takes its time), and one more line says which: they are in the file of the run, and the next one says them, once these are kept
  if (out) warn.push(notice(`${N}, texts for the next time`, by.slice(0, out).join('\n').slice(0, EACH), 'warning')); const id = sha(Buffer.from(s));
  return [...warn, ...lines.map((m, i) => notice(`${N}, ${i + 1} of ${lines.length}`, m)), ...Array.from({ length: n(s) }, (_, i) => notice(`${N}, packed ${i + 1} of ${n(s)}, ${id}`, s.slice(i * EACH, (i + 1) * EACH)))];
}
/** From the notices back to what was read: { android, ios }. list: [{ title, message }], as the API of GitHub gives them. Two machines can have said the same thing: one that has said it whole is enough. If what they say is not the same, the last one counts, and tell(app) is called. */
export function unpack(list, tell = () => {}) {
  const parts = {}, out = {}, bad = {}; for (const { title: t, message: m } of list) { const [, of, i, n, id] = /^Libraries in the app for (\w+), packed (\d+) of (\d+), (\w+)$/.exec(t || '') || []; if (of) (parts[`${of} ${n} ${id}`] ??= [])[i - 1] = m; }
  for (const [k, l] of Object.entries(parts)) { const [of, n, id] = k.split(' '), gone = Array.from({ length: +n }, (_, i) => i + 1).filter((i) => !l[i - 1]), s = l.join(''); if (gone.length) bad[of] = `of ${n} packed notices ${gone.join(', ')} are missing`; else if (sha(Buffer.from(s)) !== id) bad[of] = 'the packed notices are not what was sent'; else { const r = JSON.parse(zlib.brotliDecompressSync(Buffer.from(s, 'base64'))); if (out[r.of] && !same(out[r.of], r)) tell(r.of); out[r.of] = r; } }
  for (const [of, why] of Object.entries(bad)) if (!Object.values(out).some((r) => NAME[r.of] === of)) throw new Error(`${of}: ${why}`);
  return out;
}

// ---- the page of the game ----
/** The name of a licence, the same for all those who write it in their own way. What is not known here stays as it is. */
export const plain = ([n, u]) => (/apache/i.test(n) && /(?:version |v\.? ?|[- ])2(?:\.0)?\b/i.test(n) || /apache\.org\/licenses\/LICENSE-2\.0/i.test(u) || n === 'Apache2' ? 'Apache License 2.0' : /^(?:the )?MIT(?: licen[sc]e)?$/i.test(n) || (!n && /opensource\.org\/licen[sc]es?\/MIT/i.test(u)) ? 'MIT' : /^(?:the )?(?:new |revised )?(?:3-clause BSD|BSD[- ]3-clause|new BSD|revised BSD)(?: licen[sc]e)?$/i.test(n) ? 'BSD 3-Clause' : /^(?:the )?(?:2-clause BSD|BSD[- ]2-clause|simplified BSD)(?: licen[sc]e)?$/i.test(n) ? 'BSD 2-Clause' : n || u);
/** An agreement between its author and whoever makes the app, or something given away: there is nothing to show to who plays. Any other licence asks for its words to go along with the library, and one that nobody here knows is taken as one that asks. */
const QUIET = /Software Development Kit|Terms of Service|CC0|Public Domain|Unlicense/i, KNOWN = new Set([...SIGNS.map(([k]) => k), 'BSD 4-Clause', 'BSD 3-Clause', 'BSD 2-Clause']);
/** What the page has to show of one app: [{ lic, at, text, libs }], each licence once; then the libraries that say none; last, without a name, the words that the authors have left inside them. by: what a person has found elsewhere for a library, { id: { from, lic, text } }; an empty text: read, and it does not ask for its words. */
export function page(r) {
  const app = r.libs.filter((l) => l.in), by = r.by || {}, words = (l) => (l.got || []).filter(([, , id]) => r.texts[id]), all = app.some((l) => by[l.id]?.text || words(l).length) ? NOTES[r.of] : '', of = (l) => some(by[l.id]?.lic ? [by[l.id].lic] : l.lic.map(plain));
  const has = (l, n) => !!by[l.id]?.text || words(l).some(([f, , , k]) => (KNOWN.has(n) ? k.split(', ').includes(n) : !f.includes('#') && /licen[sc]e|copying/i.test(f))); // the words of a licence that is known are recognised; of another one, its own file is taken for them
  const out = group(app, (l) => { const n = of(l), rest = n.filter((k) => k !== 'Apache License 2.0' && !QUIET.test(k)), t = !n.length ? '' : n.join() === 'Apache License 2.0' ? APACHE : rest.length && rest.every((k) => has(l, k)) ? all : ''; return JSON.stringify([n.join(', ') || UNSAID, t ? '' : by[l.id]?.from || some(l.lic.map(([k, u]) => (k ? u : ''))).join(' '), t]); }).map(([k, l]) => { const [name, at, t] = JSON.parse(k); return { lic: name, ...(at && { at }), ...(t && { text: t }), libs: l.map((x) => x.id) }; });
  return [...out.filter((g) => g.lic !== UNSAID), ...out.filter((g) => g.lic === UNSAID), ...(all ? [{ lic: '', text: all, libs: [] }] : [])];
}
/** The file with those words: each once, under the names of the libraries that have it. */
export const notes = (r) => { const at = {}, app = r.libs.filter((l) => l.in); for (const l of app) for (const [f, , id] of l.got || []) if (r.texts[id]) (at[id] ??= []).push(`${l.id} (${f.replace(/^.*!\//, '')})`); return [...Object.entries(at).map(([id, l]) => [l.join('\n'), r.texts[id]]), ...app.filter((l) => r.by?.[l.id]?.text).map((l) => [`${l.id} (${r.by[l.id].from})`, r.by[l.id].text])].map(([who, t]) => `${who}\n\n${t}\n`).join(`\n${'-'.repeat(60)}\n\n`); };
/** What still needs a person before the page can go in a shop: [library, why]. */
export function open(r) {
  const app = r.libs.filter((l) => l.in), at = (l) => l.home || 'its author', put = (l, x) => `put it in ${KEPT[r.of]}: "by": { ${JSON.stringify(l.id)}: { "from": "the address where it is written", ${x} } }`;
  return app.flatMap((l) => { const [g] = page({ ...r, libs: [l] }), miss = (l.got || []).filter(([, , id, k]) => !r.texts[id] && k !== 'Apache License 2.0').map(([f, , id]) => `the text ${f} (${id}) did not fit in the notices: with ${KEPT[r.of]} in the project, the machines say it the next time`); return [...(g.lic === UNSAID ? [`it says no licence. Ask ${at(l)}, and ${put(l, '"lic": "its name", "text": "its words"')}`] : !g.text && r.by?.[l.id]?.text !== '' && g.lic.split(', ').some((k) => !QUIET.test(k)) ? [`${g.lic}${g.at ? ` (${g.at})` : ''}: its words have to go along with it, and they are not inside it. Take them from ${at(l)}, and ${put(l, '"text": "the words, or nothing if you have read that it does not ask for them"')}`] : []), ...miss].map((why) => [l.id, why]); });
}
const BLOCK = /(export const INSIDE = )\{[\s\S]*?\n\};/, js = (v) => `'${`${v}`.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
/** web/src/licences.js with what is kept in it. */
export const filled = (src, kept) => { const now = { ...kept }; return src.replace(BLOCK, (_, a) => `${a}{\n${Object.keys(KEPT).map((of) => (now[of] ? `  ${of}: [\n${page(now[of]).map((g) => `    { lic: ${js(g.lic)}${g.at ? `, at: ${js(g.at)}` : ''}${g.text ? `, text: ${js(g.text)}` : ''}, libs: [${g.libs.map(js).join(', ')}] },`).join('\n')}\n  ],` : new RegExp(`^  ${of}: \\[[\\s\\S]*?^  \\],.*$`, 'm').exec(src)?.[0] || `  ${of}: [],`)).join('\n')}\n};`); };
/** What is written there: what the machines have said now, with the texts that were kept already and with what a person has added. */
export const held = (r, was) => ({ ...r, texts: Object.fromEntries(some(r.libs.flatMap((l) => (l.got || []).map((g) => g[2]))).map((id) => [id, r.texts[id] || was?.texts[id]]).filter(([, t]) => t)), ...(was?.by && { by: was.by }) });
export const kept = () => Object.fromEntries(Object.entries(KEPT).map(([k, f]) => [k, text(new URL(f, ROOT))]).filter(([, t]) => t).map(([k, t]) => [k, JSON.parse(t)]));
/** As it is kept: one library to a line, so that what changes can be seen. */
export const written = (r) => `{\n${Object.entries(r).filter(([k]) => k !== 'odd').map(([k, v]) => `${JSON.stringify(k)}: ${Array.isArray(v) && k !== 'asked' ? `[\n${v.map((x) => JSON.stringify(x)).join(',\n')}\n]` : v && typeof v === 'object' && !Array.isArray(v) ? `{\n${Object.entries(v).map(([a, b]) => `${JSON.stringify(a)}: ${JSON.stringify(b)}`).join(',\n')}\n}` : JSON.stringify(v)}`).join(',\n')}\n}\n`;

const mine = () => { try { return fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; } }; // by whatever way it was called: a program that does nothing, and does not say so, is the worst one here
if (mine()) {
  const [what, ...a] = process.argv.slice(2), REPOS = (process.env.REPOS || 'https://dl.google.com/dl/android/maven2 https://repo.maven.apache.org/maven2').split(' ');
  const ask = (f) => { for (const r of REPOS) try { return execFileSync('curl', ['-sfL', '--retry', '2', '-m', '40', `${r}/${f}`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch { /* not in this one */ } return ''; };
  if (what === 'android' || what === 'ios') {
    const out = a.pop(); fs.mkdirSync(out, { recursive: true }); let r; try { r = what === 'android' ? android(text(a[0]), a[1], ask) : ios(a[0], text(a[1]), a[2]); } catch (e) { console.log(notice(`Libraries in the app for ${NAME[what]}, not read`, `${e.stack}`.slice(0, EACH), 'warning')); process.exit(0); }
    const l = notices(r, kept()[what] || null), all = told(r, true).join('\n'), few = told(r).join('\n'), box = (t) => `\n\`\`\`\`\n${t}\n\`\`\`\`\n`; fs.writeFileSync(path.join(out, 'licences.log'), `${[...r.odd, all].join('\n')}\n`); fs.writeFileSync(path.join(out, 'licences-record.log'), written(r)); fs.writeFileSync(path.join(out, 'licences-notices.txt'), `${l.join('\n')}\n`); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n### ${what === 'android' ? 'Le librerie dentro l’app per Android, e le loro licenze' : 'The libraries inside the app, and their licences'}\n${box(few.slice(0, 2e5))}\n<details><summary>${what === 'android' ? 'Con i testi interi' : 'With the whole texts'}</summary>\n${box(all.slice(0, 6e5))}\n</details>\n`); console.log(l.slice(0, STEP).join('\n'));
  } else if (what === 'read') { const got = unpack(a.flatMap((f) => { const j = JSON.parse(text(f)); return Array.isArray(j) ? j : Object.values(j).filter(Array.isArray).flat(); }), (of) => console.log(`${NAME[of]}: the machines have not all said the same thing. What the last one has said is kept: to choose another one, give the notices of that one alone`)), old = kept(); for (const [k, r] of Object.entries(got)) { const now = held(r, old[k]), lack = some(now.libs.flatMap((l) => (l.got || []).filter(([, , id, x]) => !now.texts[id] && x !== 'Apache License 2.0').map((g) => g[2]))).length; fs.writeFileSync(new URL(KEPT[k], ROOT), written(now)); console.log(`${KEPT[k]}: ${r.libs.filter((l) => l.in).length} libraries${lack ? `; ${lack} texts did not fit in the notices: put this file in the project, and the machines say them the next time` : ''}`); } if (!Object.keys(got).length) { console.log('There is no packed notice in there'); process.exitCode = 1; } }
  else if (what === 'page') { const k = kept(); fs.writeFileSync(PAGE, filled(fs.readFileSync(PAGE, 'utf8'), k)); for (const [of, r] of Object.entries(k)) { const t = notes(r), f = new URL(`web/${NOTES[of]}`, ROOT); if (t) fs.writeFileSync(f, t); else fs.rmSync(f, { force: true }); console.log(`${NAME[of]}: ${page(r).map((g) => `${g.lic || 'the words of the authors'} ${g.libs.length || ''}`.trim()).join(', ')}`); for (const [l, why] of open(r)) console.log(`- ${l}: ${why}`); for (const l of r.libs) if (l.in && /^already compiled/.test(l.is || '')) console.log(`- ${l.id}: ${l.is}. What its LICENSE says can be true of the package only: look at what its author says of that library`); } }
  else { console.log('node tools/app_licences.mjs android | ios | read | page: how, is written at the top of the file'); process.exitCode = 1; }
}
