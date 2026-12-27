import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('auto-merge uses a repository secret token', () => {
  it('queues auto-merge with AUTO_MERGE_TOKEN and does not use github.token', () => {
    const workflow = readRepoFile('.github/workflows/auto-merge.yml');

    expect(workflow).toMatch(/secrets\.AUTO_MERGE_TOKEN/);
    expect(workflow).toMatch(/GH_TOKEN:\s*\$\{\{\s*secrets\.AUTO_MERGE_TOKEN\s*\}\}/);
    expect(workflow).not.toMatch(/\$\{\{\s*github\.token\s*\}\}/);
    expect(workflow).not.toMatch(/GH_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/);
  });

  it('fails clearly when AUTO_MERGE_TOKEN is missing and does not fall back', () => {
    const workflow = readRepoFile('.github/workflows/auto-merge.yml');

    expect(workflow).toMatch(/AUTO_MERGE_TOKEN repository secret is missing/);
    expect(workflow).toMatch(/exit 1/);
    expect(workflow).not.toMatch(/secrets\.AUTO_MERGE_TOKEN\s*\|\|/);
    expect(workflow).not.toMatch(/\$\{\{\s*github\.token\s*\}\}/);
  });

  it('refuses to run the merge script when GH_TOKEN is missing', () => {
    const result = spawnSync(process.execPath, ['scripts/enable-auto-merge.mjs'], {
      cwd: repoRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        GH_TOKEN: '',
        GITHUB_TOKEN: 'should-not-be-used',
        REPO: 'WijanDev/khhub',
        PR_NUMBER: '1',
      },
    });

    expect(result.status).toBe(1);
    expect(`${result.stderr}\n${result.stdout}`).toMatch(/AUTO_MERGE_TOKEN/);
    expect(`${result.stderr}\n${result.stdout}`).not.toMatch(/should-not-be-used/);
  });

  it('documents the secret name without storing a token value', () => {
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const notes = readRepoFile('docs/features/release-notes.md');
    const testing = readRepoFile('docs/stack/testing.md');
    const workflow = readRepoFile('.github/workflows/auto-merge.yml');
    const script = readRepoFile('scripts/enable-auto-merge.mjs');

    for (const text of [gitFlow, notes, testing, workflow, script]) {
      expect(text).toMatch(/AUTO_MERGE_TOKEN/);
      expect(text).not.toMatch(/ghp_[A-Za-z0-9]+/);
      expect(text).not.toMatch(/github_pat_[A-Za-z0-9]+/);
    }
  });
});
