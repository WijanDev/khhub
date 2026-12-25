import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

const gitArtifactInstructions = [
  /roadmap\/plans\/<jira-key>\.md/,
  /roadmap\/reviews\/<jira-key>/,
  /evidence\/<jira-key>/,
  /evidence\/<ticket-id>/,
  /Leave evidence under `evidence\//,
  /Save the plan to `roadmap\/plans\//,
  /Write `roadmap\/reviews\//,
  /Keep the feature plan at `roadmap\/plans\//,
];

describe('KH-58 ticket artifacts stay out of git', () => {
  it('stops agent instructions from writing evidence, plans, or reviews into git', () => {
    const files = [
      join(repoRoot, 'AGENTS.md'),
      join(repoRoot, '.cursor/rules/development-loop.mdc'),
      ...collectFiles(join(repoRoot, '.agents')),
    ].filter((file) => file.endsWith('.md') || file.endsWith('.mdc'));

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      const relativePath = relative(repoRoot, file);
      for (const pattern of gitArtifactInstructions) {
        expect(text, `${relativePath} still matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('tells agents to attach future evidence to Jira or the pull request', () => {
    const loop = [
      readRepoFile('AGENTS.md'),
      readRepoFile('.agents/workflow.md'),
      readRepoFile('.agents/skills/capture-evidence/SKILL.md'),
      readRepoFile('.cursor/rules/development-loop.mdc'),
    ].join('\n');

    expect(loop).toMatch(/Jira ticket|Jira work item/i);
    expect(loop).toMatch(/pull request/i);
    expect(loop).toMatch(/do not commit|Do not commit|not committed|out of git/i);
  });

  it('keeps use cases, docs, and features in the repository', () => {
    expect(existsSync(join(repoRoot, 'docs/docs.md'))).toBe(true);
    expect(existsSync(join(repoRoot, 'docs/features'))).toBe(true);
    expect(existsSync(join(repoRoot, 'docs/use-cases/README.md'))).toBe(true);
    expect(existsSync(join(repoRoot, 'docs/use-cases/auth/UC-AUTH-001-sign-in.md'))).toBe(true);
    expect(existsSync(join(repoRoot, 'docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md'))).toBe(
      true,
    );
    expect(existsSync(join(repoRoot, 'roadmap/unify-tanstack-start.md'))).toBe(true);
  });
});
