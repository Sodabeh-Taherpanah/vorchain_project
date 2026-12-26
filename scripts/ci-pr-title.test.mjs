import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./ci-pr-title.sh', import.meta.url));
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Runs the gate with a fake `gh` that serves `firstCommit` and records the PATCHed title. */
function run({ title, firstCommit, patchFails = false }) {
  const dir = mkdtempSync(join(tmpdir(), 'pr-title-'));
  const patched = join(dir, 'patched');
  const gh = join(dir, 'gh');
  writeFileSync(
    gh,
    `#!/usr/bin/env bash
if [[ "$*" == *"--method PATCH"* ]]; then
  ${patchFails ? 'exit 1' : `printf '%s' "\${@: -1}" > "${patched}"`}
  exit 0
fi
printf '%s\\n' "$FIRST_COMMIT"
`,
  );
  chmodSync(gh, 0o755);
  const result = spawnSync('bash', [SCRIPT], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${dir}:${process.env.PATH}`,
      PR_TITLE: title,
      PR_NUMBER: '7',
      REPO: 'owner/repo',
      FIRST_COMMIT: firstCommit,
    },
  });
  return {
    status: result.status,
    patched: existsSync(patched) ? readFileSync(patched, 'utf8') : null,
  };
}

test('a valid title passes untouched', () => {
  const r = run({ title: 'feat: add contact form', firstCommit: 'feat(web): other' });
  assert.deepEqual(r, { status: 0, patched: null });
});

test('the title GitHub derives from a branch name is repaired from the first commit', () => {
  const r = run({ title: 'Feat/contact form', firstCommit: 'feat(web): add contact form' });
  assert.deepEqual(r, { status: 0, patched: 'title=feat(web): add contact form' });
});

test('an invalid title with an invalid first commit fails and changes nothing', () => {
  const r = run({ title: 'Feat/contact form', firstCommit: 'Update stuff' });
  assert.deepEqual(r, { status: 1, patched: null });
});

test('a repair that GitHub refuses (e.g. read-only fork token) still fails the check', () => {
  const r = run({
    title: ' the squash-merge commit',
    firstCommit: 'fix(ci): repair',
    patchFails: true,
  });
  assert.equal(r.status, 1);
});
