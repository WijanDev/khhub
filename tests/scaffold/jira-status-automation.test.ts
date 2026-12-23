import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

const unpaddedKey = /\bKH-[1-9]\d*\b/;
const paddedKey = /\bKH-0\d+\b/;

describe('KH-44 Jira status automation', () => {
  it('documents the existing statuses and does not add a planning status', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    expect(docs).toMatch(/Por hacer/);
    expect(docs).toMatch(/En curso/);
    expect(docs).toMatch(/En revisión/);
    expect(docs).toMatch(/Bloqueado/);
    expect(docs).toMatch(/Finalizado/);
    expect(docs).toMatch(/no separate planning status/i);
    expect(docs).not.toMatch(/En planificación/i);
  });

  it('moves to En curso when planning starts and when implementation starts', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');
    const planSkill = readRepoFile('.agents/skills/plan-feature/SKILL.md');
    const developSkill = readRepoFile('.agents/skills/develop-feature/SKILL.md');

    expect(docs).toMatch(/Planning starts[\s\S]{0,80}En curso/);
    expect(docs).toMatch(/Implementation starts[\s\S]{0,80}En curso/);
    expect(docs).toMatch(/Branch created/);
    expect(planSkill).toMatch(/planning starts[\s\S]{0,120}En curso/i);
    expect(developSkill).toMatch(/implementation starts[\s\S]{0,120}En curso/i);
  });

  it('moves to En revisión when a linked pull request opens against main', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');

    expect(docs).toMatch(/Pull request created/);
    expect(docs).toMatch(/En revisión/);
    expect(docs).toMatch(/destination branch[\s\S]{0,40}`main`/i);
    expect(gitFlow).toMatch(/En revisión/);
    expect(sync).toMatch(/En revisión/);
  });

  it('moves to Finalizado only when the linked pull request merges to main and no linked pull request stays open', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    expect(docs).toMatch(/Pull request merged/);
    expect(docs).toMatch(/development\[pullrequests\]\.open = 0/);
    expect(docs).toMatch(/Finalizado/);
    expect(docs).toMatch(/merges to `main`/);
    expect(docs).toMatch(/branch other than `main`[\s\S]{0,80}does not move to Finalizado/i);
  });

  it('does not move to Finalizado on plan start, branch creation, or CI failure', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');
    const workflow = readRepoFile('.agents/workflow.md');

    expect(docs).toMatch(/Plan start[\s\S]{0,80}does not move[\s\S]{0,40}Finalizado/i);
    expect(docs).toMatch(/Branch created[\s\S]{0,120}does not move[\s\S]{0,40}Finalizado/i);
    expect(docs).toMatch(/CI fail[\s\S]{0,80}does not move[\s\S]{0,40}Finalizado/i);
    expect(docs).toMatch(/KH-49/);
    expect(workflow).not.toMatch(/Jira status stays unchanged by this loop/);
  });

  it('requires the unpadded Jira key on the branch, commit message, and pull request title', () => {
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    for (const text of [gitFlow, sync, docs]) {
      expect(text).toMatch(/branch/);
      expect(text).toMatch(/commit message/);
      expect(text).toMatch(/pull request title|PR title/);
      expect(text).toMatch(/KH-N|unpadded Jira key/);
    }

    expect(docs).toMatch(/KH-021/);
    expect(docs).toMatch(/does not link/);
    expect(unpaddedKey.test('feat/KH-44-status')).toBe(true);
    expect(paddedKey.test('KH-021')).toBe(true);
    expect(unpaddedKey.test('KH-021')).toBe(false);
  });

  it('keeps GitHub for Atlassian and does not add a failing Jira-key check or a CI-failure comment rule', () => {
    const docs = readRepoFile('docs/features/jira-status-automation.md');

    expect(docs).toMatch(/GitHub for Atlassian/);
    expect(docs).toMatch(/KH-50/);
    expect(docs).toMatch(/KH-49/);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-key.yml'))).toBe(false);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-ci-comment.yml'))).toBe(false);
  });

  it('tells the agent loop that Automation owns En revisión and Finalizado', () => {
    const loop = [
      readRepoFile('AGENTS.md'),
      readRepoFile('.agents/workflow.md'),
      readRepoFile('.agents/git-flow.md'),
      readRepoFile('.agents/skills/synchronize/SKILL.md'),
      readRepoFile('.cursor/rules/development-loop.mdc'),
    ].join('\n');

    expect(loop).toMatch(/Jira Automation/);
    expect(loop).toMatch(/does not mark[\s\S]{0,40}Finalizado|do not mark[\s\S]{0,40}Finalizado/i);
    expect(loop).toMatch(/commit message/);
    expect(readRepoFile('docs/docs.md')).toMatch(/jira-status-automation/);
    expect(readRepoFile('AGENTS.md')).not.toMatch(/Do not transition the Jira issue/);
    expect(readRepoFile('.agents/skills/synchronize/SKILL.md')).not.toMatch(/never transitions Jira/);
    expect(readRepoFile('.agents/git-flow.md')).toMatch(/lowercase `kh-n`/);
  });
});
