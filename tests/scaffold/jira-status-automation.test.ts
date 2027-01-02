import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

const unpaddedKey = /\bKH-[1-9]\d*\b/;
const paddedKey = /\bKH-0\d+\b/;

describe('KH-44 Linear status loop', () => {
  it('documents Todo, In Progress, In Review, and Done and does not add a planning status', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    expect(docs).toMatch(/\bTodo\b/);
    expect(docs).toMatch(/In Progress/);
    expect(docs).toMatch(/In Review/);
    expect(docs).toMatch(/\bDone\b/);
    expect(docs).toMatch(/no separate planning status/i);
    expect(docs).toMatch(/Do not create En curso, Bloqueado, Por hacer, En revisión, or Finalizado/);
    expect(existsSync(join(repoRoot, 'docs/features/jira-status-automation.md'))).toBe(false);
  });

  it('moves to In Progress when planning starts and when implementation starts', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const planSkill = readRepoFile('.agents/skills/plan-feature/SKILL.md');
    const developSkill = readRepoFile('.agents/skills/develop-feature/SKILL.md');

    expect(docs).toMatch(/Planning starts[\s\S]{0,80}In Progress/);
    expect(docs).toMatch(/Implementation starts[\s\S]{0,80}In Progress/);
    expect(planSkill).toMatch(/planning starts[\s\S]{0,120}In Progress/i);
    expect(developSkill).toMatch(/implementation starts[\s\S]{0,120}In Progress/i);
    expect(planSkill).not.toMatch(/En curso/);
    expect(developSkill).not.toMatch(/En curso/);
  });

  it('moves to In Review when a linked pull request opens against main', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');

    expect(docs).toMatch(/In Review/);
    expect(docs).toMatch(/destination branch[\s\S]{0,40}`main`|pull request[\s\S]{0,80}`main`/i);
    expect(gitFlow).toMatch(/In Review/);
    expect(sync).toMatch(/In Review/);
    expect(gitFlow).not.toMatch(/En revisión/);
    expect(sync).not.toMatch(/En revisión/);
  });

  it('moves to Done only when the linked pull request merges to main and no linked pull request stays open', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    expect(docs).toMatch(/\bDone\b/);
    expect(docs).toMatch(/merges to `main`/);
    expect(docs).toMatch(/branch other than `main`[\s\S]{0,80}does not move to Done/i);
  });

  it('does not move to Done on plan start, branch creation, or CI failure', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const workflow = readRepoFile('.agents/workflow.md');

    expect(docs).toMatch(/Plan start[\s\S]{0,80}does not move[\s\S]{0,40}Done/i);
    expect(docs).toMatch(/Branch created[\s\S]{0,120}does not move[\s\S]{0,40}Done/i);
    expect(docs).toMatch(/CI fail[\s\S]{0,80}does not move[\s\S]{0,40}Done/i);
    expect(workflow).not.toMatch(/Jira status stays unchanged by this loop/);
  });

  it('requires the unpadded Linear key on the branch, commit message, and pull request title', () => {
    const gitFlow = readRepoFile('.agents/git-flow.md');
    const sync = readRepoFile('.agents/skills/synchronize/SKILL.md');
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    for (const text of [gitFlow, sync, docs]) {
      expect(text).toMatch(/branch/);
      expect(text).toMatch(/commit message/);
      expect(text).toMatch(/pull request title|PR title/);
      expect(text).toMatch(/KH-N|unpadded Linear key/);
    }

    expect(docs).toMatch(/KH-021/);
    expect(docs).toMatch(/does not link/);
    expect(unpaddedKey.test('feat/KH-44-status')).toBe(true);
    expect(paddedKey.test('KH-021')).toBe(true);
    expect(unpaddedKey.test('KH-021')).toBe(false);
  });

  it('leaves GitHub for Atlassian untouched and does not add a CI-failure comment workflow', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');

    expect(docs).toMatch(/GitHub for Atlassian/);
    expect(docs).toMatch(/KH-50/);
    expect(existsSync(join(repoRoot, '.github/workflows/jira-ci-comment.yml'))).toBe(false);
    expect(existsSync(join(repoRoot, '.github/workflows/linear-ci-comment.yml'))).toBe(false);
  });

  it('tells the agent loop that Linear GitHub rules own In Review and Done', () => {
    const loop = [
      readRepoFile('AGENTS.md'),
      readRepoFile('.agents/workflow.md'),
      readRepoFile('.agents/git-flow.md'),
      readRepoFile('.agents/skills/synchronize/SKILL.md'),
      readRepoFile('.cursor/rules/development-loop.mdc'),
    ].join('\n');

    expect(loop).toMatch(/In Review/);
    expect(loop).toMatch(/does not mark[\s\S]{0,40}Done|do not mark[\s\S]{0,40}Done|Do not mark Done/i);
    expect(loop).toMatch(/commit message/);
    expect(loop).not.toMatch(/Jira Automation/);
    expect(loop).not.toMatch(/Finalizado/);
    expect(readRepoFile('docs/docs.md')).toMatch(/linear-status-automation/);
    expect(readRepoFile('AGENTS.md')).not.toMatch(/Do not transition the Linear issue/);
    expect(readRepoFile('.agents/skills/synchronize/SKILL.md')).not.toMatch(/never transitions Linear/);
    expect(readRepoFile('.agents/git-flow.md')).toMatch(/lowercase `kh-n`/);
  });

  it('links a pull request from KH-n in the branch name or title and does not require a kh-n label', () => {
    const docs = readRepoFile('docs/features/linear-status-automation.md');
    const gitFlow = readRepoFile('.agents/git-flow.md');

    expect(docs).toMatch(/branch name or title/i);
    expect(gitFlow).toMatch(/branch name or title|branch name, the commit message, and the pull request title/i);
    expect(docs).toMatch(/Do not create `kh-n` labels/);
  });
});
