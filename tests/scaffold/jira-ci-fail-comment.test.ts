import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-49 Linear CI-failure leaves the ticket uncommented', () => {
  it('does not comment on the linked issue when a build fails', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    expect(docs).toMatch(/CI fail[\s\S]{0,160}no comment|does not comment|without a comment/i);
    expect(docs).not.toMatch(/Comment on work item/);
    expect(docs).not.toMatch(/\{\{build\.name\}\}/);
  });

  it('leaves the issue status unchanged and does not move it to Done', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const workflow = readRepoFile('.agents/workflow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');

    expect(docs).toMatch(/does not change (its |the )?status|status stays unchanged/i);
    expect(docs).toMatch(/CI fail[\s\S]{0,120}does not move[\s\S]{0,40}Done/i);
    expect(gitFlow).toMatch(/CI fail[\s\S]{0,80}(no comment|without a comment|does not comment)/i);
    expect(workflow).toMatch(/CI fail[\s\S]{0,80}(no comment|without a comment|does not comment)/i);
    expect(sync).toMatch(/CI fail[\s\S]{0,120}(no comment|without a comment|does not comment)/i);
    expect(sync).toMatch(/does not mark[\s\S]{0,40}Done|Do not mark[\s\S]{0,40}Done/i);
    expect(gitFlow).not.toMatch(/Jira Automation comments/);
    expect(workflow).not.toMatch(/Jira Automation comments/);
    expect(sync).not.toMatch(/Jira Automation comments/);
  });

  it('uses Linear GitHub rules instead of a GitHub comment workflow or admin settings', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const ci = readRepoFile('.github/workflows/ci.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');

    expect(docs).toMatch(/Linear/);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-ci-comment.yml'))).toBe(false);
    expect(existsSync(join(repoRoot, '.github/workflows/linear-ci-comment.yml'))).toBe(false);
    expect(ci).not.toMatch(/jira/i);
    expect(ci).not.toMatch(/JIRA_/);
    expect(ci).not.toMatch(/LINEAR_/);
    expect(ruleset).not.toMatch(/KH-49/);
  });

  it('leaves KH-27 lint and KH-34 auto-merge unchanged', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const autoMerge = readRepoFile('.github/workflows/auto-merge.yml');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    expect(ci).not.toMatch(/eslint/);
    expect(existsSync(join(repoRoot, 'eslint.config.js'))).toBe(false);
    expect(autoMerge).toMatch(/Queue auto-merge/);
    expect(mergePolicy).toMatch(/sensitive path/);
    expect(docs).toMatch(/KH-27/);
    expect(docs).toMatch(/KH-34/);
  });
});
