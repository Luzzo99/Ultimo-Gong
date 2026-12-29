// What the machines of GitHub leave for the owner only: drafts, never something public, and the one of before stays until the new one is there. Run: node --test tests/draft.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SCRIPT = fileURLToPath(new URL('../tools/draft.sh', import.meta.url)), FLOWS = new URL('../../../.github/workflows/', import.meta.url);

/** Runs the script with a pretended `gh`, that writes down what it is asked. The first list of releases it gives is `older`, the answer to the question at the end is `last`, after having said `late` times that they are still two; `no` is what it says when it refuses to make the draft. */
function run({ older = '', last = 'true', late = 0, no = '' } = {}) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'draft-')), said = path.join(d, 'said'), words = path.join(d, 'words.md'), file = path.join(d, 'with space.zip'); fs.writeFileSync(words, 'From where.\n'); fs.writeFileSync(file, 'x');
  fs.writeFileSync(path.join(d, 'gh'), `#!/bin/bash
printf '%s\\n' "$*" >> "$SAID"
case "$*" in
  'api -X DELETE '*) ;;
  'api '*length*) if [ "$(grep -c length "$SAID")" -le "$LATE" ]; then echo false; else echo "$LAST"; fi;;
  'api '*) printf '%s' "$OLDER";;
  'release create '*) if [ -n "$NO" ]; then printf '%b' "$NO" >&2; exit 1; fi; [ -f "\${@: -1}" ] || exit 7;;
  *) exit 9;;
esac
`, { mode: 0o755 });
  const r = spawnSync('bash', [SCRIPT, 'oath-x', 'A title of ours', words, file], { env: { ...process.env, PATH: `${d}:${process.env.PATH}`, GH_REPO: 'someone/something', RUNNER_TEMP: d, SAID: said, OLDER: older, LAST: last, LATE: String(late), PAUSE: '0', NO: no }, encoding: 'utf8' }), log = fs.readFileSync(said, 'utf8').trim().split('\n'); fs.rmSync(d, { recursive: true });
  return { code: r.status, out: r.stdout, err: r.stderr, log, made: log.findIndex((l) => l.startsWith('release create')), gone: log.flatMap((l, i) => (l.startsWith('api -X DELETE') ? [[i, l.split('/').at(-1)]] : [])) };
}

test('the older drafts go away when the new one is there, not before', () => {
  const r = run({ older: '11\n12\n' }); assert.equal(r.code, 0, r.err + r.out); assert.deepEqual(r.gone.map((x) => x[1]), ['11', '12']); assert.ok(r.made > 0 && r.gone.every(([i]) => i > r.made)); assert.match(r.log[0], /select\(\.draft and \.tag_name == "oath-x"\)/); // only a draft of ours, never something public
  const first = run(); assert.equal(first.code, 0, first.err + first.out); assert.equal(first.gone.length, 0);
});

test('one that is refused takes nothing away, and says why where whoever looks at the run reads it', () => {
  const r = run({ older: '11', no: 'HTTP 404: Not Found\\n(https://api.github.com/x)\\n' }); assert.equal(r.code, 1); assert.equal(r.gone.length, 0); assert.match(r.out, /^::error title=The draft oath-x was refused::HTTP 404: Not Found \(https:\/\/api\.github\.com\/x\) $/m);
});

test('if at the end it is public, or there are two, the run is red', () => { const r = run({ older: '11', last: 'false' }); assert.equal(r.code, 1); assert.match(r.out, /^::error title=/m); });

test('the list of GitHub stays behind for a while: the one just taken away is still in it, and it is no fault', () => { const r = run({ older: '11', late: 3 }); assert.equal(r.code, 0, r.err + r.out); assert.equal(r.out, ''); assert.equal(r.log.filter((l) => l.includes('length')).length, 4); });

test('whatever our automations leave goes through there: a draft, without the name of a commit', () => {
  const words = run().log.find((l) => l.startsWith('release create')); assert.match(words, / --draft /); assert.doesNotMatch(words, /--target/); // GitHub refuses the commits whose automations are no longer those of a branch: a push while a run is going is enough
  let used = 0; for (const f of fs.readdirSync(FLOWS).filter((x) => /^oath-.*\.yml$/.test(x))) {
    const t = fs.readFileSync(new URL(f, FLOWS), 'utf8'); assert.doesNotMatch(t, /gh release (create|edit|upload)|releases" -[fFX]|softprops|action-gh-release/, f);
    for (const job of t.split(/\n(?= {2}[\w-]+:\n)/)) { const at = job.indexOf('tools/draft.sh'); if (at < 0) continue; used++; assert.ok(job.indexOf('actions/checkout@') > 0 && job.indexOf('actions/checkout@') < at, `${f}: the script is not on that machine`); assert.match(job, /contents: write/, f); assert.match(job, /GH_REPO: \$\{\{ github\.repository \}\}/, f); assert.match(job, /GH_TOKEN: \$\{\{ github\.token \}\}/, f); }
  } assert.ok(used >= 3, String(used));
});
