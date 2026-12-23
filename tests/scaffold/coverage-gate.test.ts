import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  COVERAGE_METRICS,
  compareCoverage,
  readCoverageTotals,
  runCoverageGate,
} from '../../scripts/check-coverage-drop.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function totals(pct: {
  statements: number;
  branches: number;
  functions: number;
  lines: number;
}) {
  return {
    statements: { pct: pct.statements },
    branches: { pct: pct.branches },
    functions: { pct: pct.functions },
    lines: { pct: pct.lines },
  };
}

describe('KH-52 coverage drop gate', () => {
  it('keeps coverage as a report when every metric holds or rises', () => {
    const baseline = totals({
      statements: 80,
      branches: 70,
      functions: 75,
      lines: 80,
    });
    const held = compareCoverage({
      baseline,
      current: totals({
        statements: 80,
        branches: 70,
        functions: 75,
        lines: 80,
      }),
    });
    const risen = compareCoverage({
      baseline,
      current: totals({
        statements: 81,
        branches: 71,
        functions: 76,
        lines: 82,
      }),
    });

    expect(held.ok).toBe(true);
    expect(held.report).toBe(true);
    expect(risen.ok).toBe(true);
    expect(risen.report).toBe(true);
  });

  it('fails when statements, branches, functions, or lines drop', () => {
    const baseline = totals({
      statements: 80,
      branches: 70,
      functions: 75,
      lines: 80,
    });

    for (const metric of COVERAGE_METRICS) {
      const current = totals({
        statements: 80,
        branches: 70,
        functions: 75,
        lines: 80,
      });
      current[metric] = { pct: baseline[metric].pct - 0.01 };

      const result = compareCoverage({ baseline, current });

      expect(result.ok).toBe(false);
      expect(result.report).toBe(false);
      expect(result.errors.join('\n')).toMatch(new RegExp(metric, 'i'));
    }
  });

  it('reads Vitest json-summary totals', () => {
    const summary = {
      total: totals({
        statements: 84.12,
        branches: 73.5,
        functions: 79,
        lines: 84.12,
      }),
    };

    expect(readCoverageTotals(summary)).toEqual(summary.total);
    expect(() => readCoverageTotals({})).toThrow(/no total metrics/i);
    expect(() =>
      readCoverageTotals({
        total: { statements: { pct: 80 } },
      }),
    ).toThrow(/missing branches percentage/i);
  });

  it('keeps a holding fixture as a report and fails a dropping fixture', () => {
    const dir = mkdtempSync(join(tmpdir(), 'khhub-coverage-gate-'));
    const baselinePath = join(dir, 'baseline.json');
    const heldPath = join(dir, 'held.json');
    const droppedPath = join(dir, 'dropped.json');
    const baseline = {
      total: totals({
        statements: 80,
        branches: 70,
        functions: 75,
        lines: 80,
      }),
    };

    writeFileSync(baselinePath, JSON.stringify(baseline));
    writeFileSync(
      heldPath,
      JSON.stringify({
        total: totals({
          statements: 80,
          branches: 71,
          functions: 75,
          lines: 80,
        }),
      }),
    );
    writeFileSync(
      droppedPath,
      JSON.stringify({
        total: totals({
          statements: 79,
          branches: 70,
          functions: 75,
          lines: 80,
        }),
      }),
    );

    const held = runCoverageGate({
      currentPath: heldPath,
      baselinePath,
    });
    const dropped = runCoverageGate({
      currentPath: droppedPath,
      baselinePath,
    });

    expect(held.ok).toBe(true);
    expect(held.report).toBe(true);
    expect(dropped.ok).toBe(false);
    expect(dropped.errors.join('\n')).toMatch(/statements/i);
    expect(() =>
      runCoverageGate({
        currentPath: join(dir, 'missing.json'),
        baselinePath,
      }),
    ).toThrow(/missing/i);
    expect(() =>
      runCoverageGate({
        currentPath: heldPath,
      }),
    ).toThrow(/BASE_SHA or BASELINE_SUMMARY/);
  });

  it.skipIf(process.env.KH_COVERAGE_GATE_INNER === '1')(
    'measures the base commit and fails when that measurement cannot run',
    () => {
    const dir = mkdtempSync(join(tmpdir(), 'khhub-coverage-base-'));
    const currentPath = join(dir, 'current.json');
    writeFileSync(
      currentPath,
      JSON.stringify({
        total: totals({
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        }),
      }),
    );

    const head = spawnSync('git', ['rev-parse', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    expect(head.status).toBe(0);

    const measured = runCoverageGate({
      repoRoot,
      currentPath,
      baseSha: head.stdout.trim(),
    });

    expect(measured.lines.length).toBe(COVERAGE_METRICS.length);
    expect(() =>
      runCoverageGate({
        repoRoot,
        currentPath,
        baseSha: 'not-a-valid-base-sha',
      }),
    ).toThrow(/failed/i);
    },
    60_000,
  );

  it('fails the required coverage job on a pull request drop and keeps a holding run as a report', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const vitestConfig = readRepoFile('vitest.config.ts');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');

    expect(ci).toMatch(/name: Run Tests & Coverage/);
    expect(ci).toMatch(/npm run test:coverage/);
    expect(ci).toMatch(/check-coverage-drop\.mjs/);
    expect(ci).toMatch(/github\.event_name == 'pull_request'/);
    expect(ci).toMatch(/github\.event\.pull_request\.base\.sha/);
    expect(vitestConfig).toMatch(/json-summary/);
    expect(ruleset).toMatch(/Run Tests & Coverage/);
    expect(existsSync(join(repoRoot, 'scripts/check-coverage-drop.mjs'))).toBe(true);
  });

  it('does not change required check names, auto-merge policy, or KH-27 lint', () => {
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(ruleset).toMatch(/"context": "Run Tests & Coverage"/);
    expect(ruleset).not.toMatch(/Coverage drop/);
    expect(mergePolicy).toMatch(/Run Tests & Coverage/);
    expect(ci).not.toMatch(/eslint/);
    expect(existsSync(join(repoRoot, 'eslint.config.js'))).toBe(false);
  });

  it('documents that a coverage drop fails the pull request and holding coverage stays a report', () => {
    const feature = readRepoFile('docs/features/coverage-gate.md');
    const testing = readRepoFile('docs/stack/testing.md');
    const docs = readRepoFile('docs/docs.md');

    expect(feature).toMatch(/drop in test coverage fails the pull request/i);
    expect(feature).toMatch(/blocks the merge/i);
    expect(feature).toMatch(/stays a report/i);
    expect(feature).toMatch(/KH-44/);
    expect(feature).toMatch(/KH-27/);
    expect(testing).toMatch(/check-coverage-drop\.mjs|coverage drop/i);
    expect(docs).toMatch(/coverage-gate|coverage drop/i);
  });
});
