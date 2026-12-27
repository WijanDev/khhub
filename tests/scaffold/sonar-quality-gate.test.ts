import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function handledPromise(source: string, call: string): boolean {
  const escaped = call.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:await|void)\\s+${escaped}|${escaped}\\s*\\.catch\\s*\\(`).test(source);
}

describe('Sonar way quality gate on main', () => {
  it('handles the three unhandled promises that keep new-code reliability at C', () => {
    const users = readRepoFile('src/shared/infrastructure/lib/queries/users.ts');
    const store = readRepoFile('src/shared/application/stores/app-store.ts');
    const signOut = readRepoFile('src/features/app/presentation/ui/signout.tsx');

    expect(handledPromise(users, 'queryClient.invalidateQueries({ queryKey: userKeys.list() })')).toBe(
      true,
    );
    expect(handledPromise(store, 'i18n.changeLanguage(language)')).toBe(true);
    expect(handledPromise(signOut, "navigate({ to: '/' })")).toBe(true);
  });

  it('does not add a CI coverage gate or a CI npm audit job', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    expect(ci).not.toMatch(/coverageThreshold|coverage.?gate|--coverage\.thresholds/i);
    expect(ci).not.toMatch(/npm audit/);
    expect(ci).toMatch(/node-version: 26/);
  });

  it('documents that coverage is evaluated in the Sonar quality gate and main must pass that gate', () => {
    const testing = readRepoFile('docs/stack/testing.md');
    expect(testing).toMatch(/coverage is evaluated in the Sonar quality gate/i);
    expect(testing).toMatch(/`?main`? must pass that gate/i);
    expect(testing).not.toMatch(/KH-62/);
  });
});
