import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import {
  checkJiraKey,
  hasUnpaddedJiraKey,
} from '../../scripts/check-jira-key.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-50 Linear key check', () => {
  it('accepts an unpadded KH-N key and rejects a missing or padded key', () => {
    expect(hasUnpaddedJiraKey('KH-50 — Require the Linear key')).toBe(true);
    expect(hasUnpaddedJiraKey('Require the Linear key')).toBe(false);
    expect(hasUnpaddedJiraKey('KH-021 — padded id')).toBe(false);
    expect(hasUnpaddedJiraKey('kh-50 — lowercase')).toBe(false);
  });

  it('passes when the pull request title and every non-merge commit have a Linear key', () => {
    const result = checkJiraKey({
      title: 'KH-50 — Require the Linear key in the PR title and commit message',
      commits: [
        { message: 'KH-50 — Add the Linear key check', parents: ['aaa'] },
        { message: 'KH-50 — Cover the missing-key failure', parents: ['bbb'] },
      ],
    });

    expect(result.ok).toBe(true);
  });

  it('fails when the pull request title has no Linear key', () => {
    const result = checkJiraKey({
      title: 'Require the Linear key in the PR title and commit message',
      commits: [{ message: 'KH-50 — Add the Linear key check', parents: ['aaa'] }],
    });

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/pull request title/i);
  });

  it('fails when a commit message has no Linear key', () => {
    const result = checkJiraKey({
      title: 'KH-50 — Require the Linear key in the PR title and commit message',
      commits: [
        { message: 'KH-50 — Add the Linear key check', parents: ['aaa'] },
        { message: 'Add the Linear key check', parents: ['bbb'] },
      ],
    });

    expect(result.ok).toBe(false);
    expect(result.errors.join('\n')).toMatch(/commit message/i);
  });

  it('fails a padded KH-021 key and skips merge commits', () => {
    const padded = checkJiraKey({
      title: 'KH-021 — padded title',
      commits: [{ message: 'KH-021 — padded commit', parents: ['aaa'] }],
    });
    const mergeOnlyGap = checkJiraKey({
      title: 'KH-50 — Require the Linear key',
      commits: [
        { message: 'KH-50 — Add the Linear key check', parents: ['aaa'] },
        { message: 'Merge branch main into the ticket branch', parents: ['aaa', 'bbb'] },
      ],
    });

    expect(padded.ok).toBe(false);
    expect(mergeOnlyGap.ok).toBe(true);
  });

  it('passes a Dependabot pull request that has no Linear key', () => {
    const result = checkJiraKey({
      title: 'Bump the github-actions group across 1 directory with 3 updates',
      author: 'dependabot[bot]',
      commits: [
        {
          message: 'Bump the github-actions group across 1 directory with 3 updates',
          parents: ['aaa'],
        },
      ],
    });

    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('still fails a human or other bot pull request that has no Linear key', () => {
    const human = checkJiraKey({
      title: 'Bump a dependency',
      author: 'WijanDev',
      commits: [{ message: 'Bump a dependency', parents: ['aaa'] }],
    });
    const otherBot = checkJiraKey({
      title: 'Bump a dependency',
      author: 'github-actions[bot]',
      commits: [{ message: 'Bump a dependency', parents: ['aaa'] }],
    });
    const missingAuthor = checkJiraKey({
      title: 'Bump a dependency',
      commits: [{ message: 'Bump a dependency', parents: ['aaa'] }],
    });

    expect(human.ok).toBe(false);
    expect(otherBot.ok).toBe(false);
    expect(missingAuthor.ok).toBe(false);
  });

  it('adds a pull request check that re-runs when the title is edited', () => {
    const workflow = readRepoFile('.github/workflows/jira-key.yml');

    expect(workflow).toMatch(/name: Linear key/);
    expect(workflow).not.toMatch(/name: Jira key/);
    expect(workflow).toMatch(/pull_request:/);
    expect(workflow).toMatch(/edited/);
    expect(workflow).toMatch(/check-jira-key\.mjs/);
    expect(workflow).toMatch(/github\.event\.pull_request\.title/);
    expect(workflow).toMatch(/PR_AUTHOR:\s*\$\{\{\s*github\.event\.pull_request\.user\.login\s*\}\}/);
    expect(workflow).not.toMatch(/github\.actor/);
    expect(workflow).not.toMatch(/autolink/i);
    expect(workflow).not.toMatch(/if:\s*.*dependabot/i);
  });

  it('does not change required checks, auto-merge, or KH-27 lint', () => {
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(ruleset).not.toMatch(/Jira key|Linear key/);
    expect(mergePolicy).not.toMatch(/Jira key|Linear key/);
    expect(ci).not.toMatch(/eslint/);
    expect(existsSync(join(repoRoot, 'eslint.config.js'))).toBe(false);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-ci-comment.yml'))).toBe(false);
    expect(existsSync(join(repoRoot, '.github/workflows/linear-ci-comment.yml'))).toBe(false);
  });

  it('documents the failing check and that GitHub Free does not autolink', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const testing = readRepoFile('docs/stack/testing.md');

    expect(docs).toMatch(/GitHub Free does not autolink/);
    expect(docs).toMatch(/Linear key/);
    expect(docs).toMatch(/fails when the pull request title or (a |the )?commit message has no Linear key/i);
    expect(docs).toMatch(/dependabot\[bot\]/);
    expect(docs).not.toMatch(/KH-50 is the later failing check/);
    expect(testing).toMatch(/Linear key/);
    expect(testing).toMatch(/check-jira-key\.mjs|jira-key\.yml/);
    expect(testing).toMatch(/dependabot\[bot\]/);
  });
});
