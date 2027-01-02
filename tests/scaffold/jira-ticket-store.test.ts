import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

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

const kh4ProjectUrl =
  'https://linear.app/kingdom-hall-hub/project/kh-020-unify-the-app-on-tanstack-start-3889be84577e';
const kh74ProjectUrl =
  'https://linear.app/kingdom-hall-hub/project/kh-74-congregation-modules-epic-bf5feeaade30';

describe('KH-83 Linear is the only ticket store', () => {
  it('keeps the unification process and does not require plans or reviews in git', () => {
    expect(existsSync(join(repoRoot, 'roadmap/unify-tanstack-start.md'))).toBe(true);
    const loop = [readRepoFile('AGENTS.md'), readRepoFile('.agents/workflow.md')].join('\n');
    expect(loop).not.toMatch(/roadmap\/plans\/<jira-key>\.md/);
    expect(loop).not.toMatch(/roadmap\/reviews\/<jira-key>/);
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

  it('tells the agent loop to load Linear and stop when Linear cannot be read', () => {
    const loop = [readRepoFile('AGENTS.md'), readRepoFile('.agents/workflow.md')].join('\n');

    expect(loop).toMatch(/Linear team KH Hub/);
    expect(loop).toMatch(/If Linear cannot be read, stop/);
    expect(loop).toMatch(/Do not create a local ticket file/);
    expect(loop).not.toMatch(/Jira project KH is the only ticket store/);
    expect(loop).not.toMatch(/roadmap\/todo/);
    expect(loop).not.toMatch(/roadmap\/done/);
  });

  it('replaces the Jira writing skill with a Linear writing skill and creates no kh-n labels', () => {
    const agents = readRepoFile('AGENTS.md');
    const writeSkill = readRepoFile('.agents/skills/write-linear-ticket/SKILL.md');
    const loop = [
      agents,
      readRepoFile('.agents/README.md'),
      readRepoFile('.agents/roles.md'),
      readRepoFile('.agents/workflow.md'),
      readRepoFile('.cursor/rules/development-loop.mdc'),
    ].join('\n');

    expect(existsSync(join(repoRoot, '.agents/skills/write-linear-ticket/SKILL.md'))).toBe(true);
    expect(existsSync(join(repoRoot, '.agents/skills/write-linear-ticket/reference.md'))).toBe(true);
    expect(existsSync(join(repoRoot, '.agents/skills/write-jira-ticket/SKILL.md'))).toBe(false);
    expect(existsSync(join(repoRoot, '.agents/skills/write-jira-ticket/reference.md'))).toBe(false);
    expect(agents).toMatch(/write-linear-ticket/);
    expect(loop).not.toMatch(/write-jira-ticket/);
    expect(writeSkill).toMatch(/Do not create `kh-n` labels|Do not create kh-n labels/i);
    expect(writeSkill).toMatch(/kingdom-hall-hub/);
    expect(writeSkill).toMatch(/KH Hub/);
  });

  it('rewrites historical Jira URLs, including the KH-4 and KH-74 project URLs', () => {
    const files = [
      ...collectFiles(join(repoRoot, 'docs')),
      ...collectFiles(join(repoRoot, '.agents')),
      ...collectFiles(join(repoRoot, '.cursor')),
      join(repoRoot, 'README.md'),
      join(repoRoot, 'AGENTS.md'),
      join(repoRoot, 'roadmap/roadmap.md'),
      join(repoRoot, 'roadmap/unify-tanstack-start.md'),
      join(repoRoot, 'roadmap/plans/README.md'),
    ].filter((file) => file.endsWith('.md') || file.endsWith('.mdc'));

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      const relativePath = relative(repoRoot, file);
      expect(text, relativePath).not.toMatch(/wijandev\.atlassian\.net/);
    }

    expect(readRepoFile('roadmap/unify-tanstack-start.md')).toContain(kh4ProjectUrl);
    expect(readRepoFile('.agents/roles.md')).toContain(kh4ProjectUrl);

    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      if (/\bKH-74\b/.test(text) && /linear\.app/.test(text)) {
        expect(text, relative(repoRoot, file)).toContain(kh74ProjectUrl);
      }
    }
  });
});
