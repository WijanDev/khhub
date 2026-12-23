import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-49 Jira CI-failure comment', () => {
  it('comments on the linked work item when a build fails', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    expect(docs).toMatch(/Build failed/);
    expect(docs).toMatch(/Comment on work item|comments on the (KH )?work item/i);
    expect(docs).toMatch(/\{\{build\.name\}\}/);
    expect(docs).toMatch(/\{\{build\.state\}\}/);
    expect(docs).toMatch(/\{\{build\.url\}\}/);
    expect(docs).toMatch(/\{\{build\.refs\}\}/);
  });

  it('leaves the work item status unchanged and does not move it to Finalizado', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const workflow = readRepoFile('.agents/workflow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');

    expect(docs).toMatch(/does not change (its |the )?status/i);
    expect(docs).toMatch(/CI fail[\s\S]{0,120}does not move[\s\S]{0,40}Finalizado/i);
    expect(docs).toMatch(/Do not (add a rule that )?transition/i);
    expect(gitFlow).toMatch(/CI fail[\s\S]{0,80}comment/i);
    expect(workflow).toMatch(/CI fail[\s\S]{0,80}comment/i);
    expect(sync).toMatch(/CI fail[\s\S]{0,120}comment/i);
    expect(sync).toMatch(/does not mark[\s\S]{0,40}Finalizado|Do not mark[\s\S]{0,40}Finalizado/i);
  });

  it('uses Jira Automation instead of a GitHub comment workflow or admin settings', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');
    const ci = readRepoFile('.github/workflows/ci.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');

    expect(docs).toMatch(/Jira Automation/);
    expect(docs).toMatch(/GitHub for Atlassian/);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-ci-comment.yml'))).toBe(false);
    expect(ci).not.toMatch(/jira/i);
    expect(ci).not.toMatch(/JIRA_/);
    expect(ruleset).not.toMatch(/KH-49/);
    expect(existsSync(join(repoRoot, '.github/dependabot.yml'))).toBe(false);
  });

  it('leaves KH-27 lint and KH-34 auto-merge unchanged', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const autoMerge = readRepoFile('.github/workflows/auto-merge.yml');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    expect(ci).not.toMatch(/eslint/);
    expect(existsSync(join(repoRoot, 'eslint.config.js'))).toBe(false);
    expect(autoMerge).toMatch(/Queue auto-merge/);
    expect(mergePolicy).toMatch(/sensitive path/);
    expect(docs).toMatch(/KH-27/);
    expect(docs).toMatch(/KH-34/);
  });
});
