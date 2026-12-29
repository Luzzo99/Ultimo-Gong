// What a run of all the tests says on the machines of GitHub (.github/workflows/oath-tests.yml): one ::error for each test that fails, on its line of its file, and in the summary how many files there were, how many tests passed and how many did not. A test that is skipped
// is told as one that fails, and so is a file in which no test has run: there everything has to. Of a file that hangs or falls, the test it was in. On one's own computer: node --test --test-reporter=./tests/annotate.mjs tests/*.test.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.env.GITHUB_WORKSPACE || process.cwd(), safe = (t) => String(t).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A'), short = (t, n) => (t.length > n ? `${t.slice(0, n)}…` : t);
/** Why it failed, in a few lines: what the test itself says first. */
const why = (e) => short(String(e?.cause?.message ?? e?.message ?? e ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6).join('\n'), 600);

export default async function* annotate(events) {
  const given = process.argv.slice(1).map((f) => path.resolve(f)).filter((f) => /\.m?js$/.test(f) && fs.existsSync(f)), heard = new Set(), on = new Map(), n = { pass: 0, fail: 0, skip: 0, mute: 0 }, bad = [];
  const tell = (file, line, name, says) => { bad.push(`\`${path.relative(process.cwd(), file)}${line > 1 ? `:${line}` : ''}\` ${name}`); return `::error file=${safe(path.relative(ROOT, file)).replace(/:/g, '%3A').replace(/,/g, '%2C')},line=${line || 1}::${safe(says ? `${name}\n${says}` : name)}\n`; };
  const mute = (f) => { n.mute++; return tell(f, 1, path.basename(f), 'in questo file non è girata nessuna prova'); };
  for await (const { type, data } of events) {
    if (!/^test:(dequeue|complete|pass|fail)$/.test(type)) continue; const file = path.resolve(data.file || data.name), whole = path.resolve(data.name) === file, now = on.get(file) || on.set(file, []).get(file); // now: what has begun in it and has not ended yet, the innermost last
    if (type === 'test:dequeue') { if (!whole) now.push(data); continue; } if (type === 'test:complete') { const i = now.findLastIndex((t) => t.name === data.name && t.nesting === data.nesting); if (i >= 0) now.splice(i, 1); continue; }
    if (data.details?.type === 'suite') continue; const at = whole ? now.at(-1) : data, off = [data.skip, data.todo].find((x) => x !== undefined && x !== false), e = data.details?.error; heard.add(file); // whole: the file itself, when it has no test or does not get to its end
    if (off !== undefined) { n.skip++; yield tell(file, data.line, data.name, typeof off === 'string' && off ? `saltata: ${off}` : 'saltata'); } else if (type === 'test:pass') { if (whole) yield mute(file); else n.pass++; }
    else { n.fail++; if (e?.failureType !== 'subtestsFailed') yield tell(file, at?.line, at?.name ?? path.basename(file), whole ? `${why(e)}\nil file non è arrivato in fondo: ${at ? 'si è fermato in questa prova' : 'il perché è nel testo delle prove'}` : why(e)); }
  }
  for (const f of given) if (!heard.has(f)) { heard.add(f); yield mute(f); } if (n.skip || n.mute || !n.pass) process.exitCode = 1;
  const rows = [['file', heard.size], ['prove passate', n.pass], ['prove fallite', n.fail], ...(n.skip ? [['prove saltate', n.skip]] : []), ...(n.mute ? [['file senza nessuna prova', n.mute]] : [])]; yield `${rows.map((r) => r.join(': ')).join(', ')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Oath, tutte le prove\n\n| Che cosa | Quanto |\n| --- | --- |\n${rows.map((r) => `| ${r.join(' | ')} |\n`).join('')}${bad.length ? `\nQueste non vanno:\n\n${bad.map((l) => `- ${l.replace(/\n/g, ' ')}\n`).join('')}` : ''}`);
}
