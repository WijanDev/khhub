import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('dependency vulnerability reporting', () => {
  it('uses Dependabot instead of a CI npm audit job', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(existsSync(join(repoRoot, '.github/dependabot.yml'))).toBe(true);
    expect(ci).not.toMatch(/name: Dependency audit/);
    expect(ci).not.toMatch(/npm audit/);
    expect(existsSync(join(repoRoot, 'scripts/npm-audit-report.mjs'))).toBe(false);
  });
});
