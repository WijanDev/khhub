import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-56 Dependabot vulnerability reporting', () => {
  it('configures weekly npm and GitHub Actions version updates', () => {
    const dependabot = readRepoFile('.github/dependabot.yml');

    expect(existsSync(join(repoRoot, '.github/dependabot.yml'))).toBe(true);
    expect(dependabot).toMatch(/^version:\s*2\s*$/m);
    expect(dependabot).toMatch(/package-ecosystem:\s*npm/);
    expect(dependabot).toMatch(/package-ecosystem:\s*github-actions/);
    expect(dependabot).toMatch(/directory:\s*["']\/["']/);
    expect(dependabot).toMatch(/interval:\s*weekly/);
    expect(dependabot).toMatch(/groups:/);
  });

  it('does not run npm audit in CI or keep the audit report script', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');

    expect(ci).not.toMatch(/name: Dependency audit/);
    expect(ci).not.toMatch(/npm audit/);
    expect(ci).not.toMatch(/npm-audit-report\.mjs/);
    expect(existsSync(join(repoRoot, 'scripts/npm-audit-report.mjs'))).toBe(false);
    expect(ruleset).not.toMatch(/Dependency audit/);
    expect(mergePolicy).not.toMatch(/Dependency audit/);
  });

  it('documents Dependabot reporting and drops the CI npm audit job', () => {
    const testing = readRepoFile('docs/stack/testing.md');
    const monorepo = readRepoFile('docs/stack/monorepo.md');
    const security = readRepoFile('docs/architecture/security.md');

    expect(testing).toMatch(/Dependabot/);
    expect(testing).not.toMatch(/Dependency audit/);
    expect(testing).toMatch(/does not run `npm audit`/);
    expect(monorepo).toMatch(/Dependabot/);
    expect(monorepo).not.toMatch(/Dependency audit/);
    expect(security).toMatch(/Dependabot/);
    expect(security).not.toMatch(/Dependency audit/);
    expect(security).toMatch(/does not run `npm audit`/);
    expect(testing).not.toMatch(/KH-56/);
    expect(monorepo).not.toMatch(/KH-56/);
    expect(security).not.toMatch(/KH-56/);
  });
});
