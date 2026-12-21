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

const retiredTicketLink =
  /\]\([^)]*(?:todo|backlog|blocked|done|in-progress)\/KH-\d+/;

describe('KH-45 Jira is the only ticket store', () => {
  it('keeps plans, reviews, and the unification process', () => {
    expect(existsSync(join(repoRoot, 'roadmap/plans'))).toBe(true);
    expect(existsSync(join(repoRoot, 'roadmap/reviews'))).toBe(true);
    expect(existsSync(join(repoRoot, 'roadmap/unify-tanstack-start.md'))).toBe(true);
    expect(readRepoFile('roadmap/plans/README.md').length).toBeGreaterThan(0);
    expect(readRepoFile('roadmap/reviews/README.md').length).toBeGreaterThan(0);
  });

  it('removes local ticket markdown', () => {
    for (const dir of ['todo', 'backlog', 'blocked', 'done', 'in-progress']) {
      expect(existsSync(join(repoRoot, 'roadmap', dir)), dir).toBe(false);
    }
  });

  it('marks UC-PLAT-001 implemented and keeps the use case', () => {
    const useCase = readRepoFile('docs/use-cases/platform/UC-PLAT-001-unify-tanstack-start.md');
    const catalog = readRepoFile('docs/use-cases/README.md');

    expect(useCase).toMatch(/\*\*Status:\*\* implemented/);
    expect(catalog).toMatch(/UC-PLAT-001[\s\S]{0,180}implemented/);
    expect(existsSync(join(repoRoot, 'docs/use-cases/auth/UC-AUTH-001-sign-in.md'))).toBe(true);
  });

  it('does not link kept docs at deleted ticket files', () => {
    const files = [
      ...collectFiles(join(repoRoot, 'docs')),
      ...collectFiles(join(repoRoot, '.agents')),
      ...collectFiles(join(repoRoot, '.cursor')),
      join(repoRoot, 'README.md'),
      join(repoRoot, 'AGENTS.md'),
      join(repoRoot, 'roadmap/roadmap.md'),
      join(repoRoot, 'roadmap/unify-tanstack-start.md'),
    ].filter((file) => file.endsWith('.md') || file.endsWith('.mdc'));

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      const relativePath = relative(repoRoot, file);
      expect(text, relativePath).not.toMatch(retiredTicketLink);
    }
  });

  it('tells the agent loop to load Jira and stop when Jira cannot be read', () => {
    const loop = [readRepoFile('AGENTS.md'), readRepoFile('.agents/workflow.md')].join('\n');

    expect(loop).toMatch(/Jira project KH/);
    expect(loop).toMatch(/If Jira cannot be read, stop/);
    expect(loop).toMatch(/Do not create a local ticket file/);
    expect(loop).not.toMatch(/roadmap\/todo/);
    expect(loop).not.toMatch(/roadmap\/done/);
  });
});
