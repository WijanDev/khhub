import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import {
  RELEASE_CONFIG_PATH,
  generateReleaseNotes,
  releaseTagForPullRequest,
  shouldGenerateReleaseNotes,
} from '../../scripts/generate-release-notes.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

const mergedToMain = {
  merged: true,
  baseRef: 'main',
  number: 58,
  title: 'KH-53 — Generate release notes from pull requests merged to main',
  author: 'WijanDev',
  htmlUrl: 'https://github.com/WijanDev/khhub/pull/58',
};

describe('KH-53 release notes from pull requests merged to main', () => {
  it('generates release notes from a pull request that merges to main', () => {
    expect(shouldGenerateReleaseNotes(mergedToMain)).toBe(true);

    const notes = generateReleaseNotes(mergedToMain);
    expect(notes).toMatch(/What's Changed/i);
    expect(notes).toMatch(/KH-53/);
    expect(notes).toMatch(/#58/);
    expect(notes).toMatch(/WijanDev/);
    expect(releaseTagForPullRequest(58)).toBe('notes-pr-58');
  });

  it('does not generate release notes when the pull request closes without merging', () => {
    const closed = { ...mergedToMain, merged: false };

    expect(shouldGenerateReleaseNotes(closed)).toBe(false);
    expect(() => generateReleaseNotes(closed)).toThrow(/merge/i);
  });

  it('does not generate release notes when the pull request merges to a branch other than main', () => {
    const otherBase = { ...mergedToMain, baseRef: 'develop' };

    expect(shouldGenerateReleaseNotes(otherBase)).toBe(false);
    expect(() => generateReleaseNotes(otherBase)).toThrow(/main/i);
  });

  it('keeps GitHub release-note config and a workflow that generates notes on merge to main', () => {
    expect(existsSync(join(repoRoot, RELEASE_CONFIG_PATH))).toBe(true);
    expect(existsSync(join(repoRoot, '.github/workflows/release-notes.yml'))).toBe(
      true,
    );

    const config = readRepoFile(RELEASE_CONFIG_PATH);
    const workflow = readRepoFile('.github/workflows/release-notes.yml');

    expect(config).toMatch(/changelog:/);
    expect(config).toMatch(/['"]\*['"]/);
    expect(workflow).toMatch(/pull_request:/);
    expect(workflow).toMatch(/closed/);
    expect(workflow).toMatch(/generate-notes|generate-release-notes/);
    expect(workflow).toMatch(/main/);
  });

  it('documents that merged pull requests are the source of the notes', () => {
    const docs = readRepoFile('docs/features/release-notes.md');
    const index = readRepoFile('docs/docs.md');

    expect(docs).toMatch(/KH-53/);
    expect(docs).toMatch(/merge to `main`/i);
    expect(docs).toMatch(/pull request/i);
    expect(index).toMatch(/release-notes\.md/);
  });

  it('leaves KH-27 lint, KH-34 auto-merge, and CI coverage gating unchanged', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const autoMerge = readRepoFile('.github/workflows/auto-merge.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const vitest = readRepoFile('vitest.config.ts');
    const docs = readRepoFile('docs/features/release-notes.md');

    expect(ci).not.toMatch(/eslint/i);
    expect(ci).not.toMatch(/coverageThreshold|coverage.?gate|--coverage\.thresholds/i);
    expect(vitest).not.toMatch(/thresholds/);
    expect(autoMerge).toMatch(/auto-merge/i);
    expect(ruleset).toMatch(/Run Tests & Coverage/);
    expect(docs).toMatch(/KH-27/);
    expect(docs).toMatch(/KH-34/);
    expect(docs).toMatch(/Sonar/i);
  });
});
