import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const COVERAGE_METRICS = ['statements', 'branches', 'functions', 'lines'];

export function readCoverageTotals(summary) {
  const total = summary?.total;
  if (!total || typeof total !== 'object') {
    throw new Error('Coverage summary has no total metrics.');
  }

  for (const metric of COVERAGE_METRICS) {
    if (typeof total[metric]?.pct !== 'number') {
      throw new Error(`Coverage summary is missing ${metric} percentage.`);
    }
  }

  return total;
}

export function compareCoverage({ baseline, current }) {
  const errors = [];
  const lines = [];

  for (const metric of COVERAGE_METRICS) {
    const before = baseline[metric].pct;
    const after = current[metric].pct;
    lines.push(`${metric}: ${before}% -> ${after}%`);

    if (after < before) {
      errors.push(
        `Coverage for ${metric} dropped from ${before}% to ${after}%.`,
      );
    }
  }

  return {
    ok: errors.length === 0,
    report: errors.length === 0,
    errors,
    lines,
  };
}

function readSummaryFile(path) {
  return readCoverageTotals(JSON.parse(readFileSync(path, 'utf8')));
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: 'inherit',
    ...options,
  });

  if ((result.status ?? 1) !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed`);
  }
}

function lockfilesMatch(leftRoot, rightRoot) {
  const left = join(leftRoot, 'package-lock.json');
  const right = join(rightRoot, 'package-lock.json');
  return existsSync(left) && existsSync(right) && readFileSync(left, 'utf8') === readFileSync(right, 'utf8');
}

function measureCoverage(cwd) {
  run(
    'npx',
    [
      'vitest',
      'run',
      '--coverage',
      '--coverage.reporter=json-summary',
    ],
    {
      cwd,
      env: {
        ...process.env,
        KH_COVERAGE_GATE_INNER: '1',
      },
    },
  );

  return readSummaryFile(join(cwd, 'coverage', 'coverage-summary.json'));
}

function measureBaseCoverage(repoRoot, baseSha) {
  const worktree = mkdtempSync(join(tmpdir(), 'khhub-coverage-base-'));

  try {
    run('git', ['worktree', 'add', '--detach', worktree, baseSha], { cwd: repoRoot });

    if (lockfilesMatch(repoRoot, worktree) && existsSync(join(repoRoot, 'node_modules'))) {
      symlinkSync(join(repoRoot, 'node_modules'), join(worktree, 'node_modules'));
    } else {
      run('npm', ['ci', '--ignore-scripts'], { cwd: worktree });
    }

    return measureCoverage(worktree);
  } finally {
    spawnSync('git', ['worktree', 'remove', '--force', worktree], {
      cwd: repoRoot,
      encoding: 'utf8',
    });
    rmSync(worktree, { recursive: true, force: true });
  }
}

export function runCoverageGate({
  repoRoot = process.cwd(),
  currentPath = join(repoRoot, 'coverage', 'coverage-summary.json'),
  baselinePath,
  baseSha,
} = {}) {
  if (!existsSync(currentPath)) {
    throw new Error(`Current coverage summary is missing: ${currentPath}`);
  }

  const current = readSummaryFile(currentPath);

  let baseline;
  if (baselinePath) {
    baseline = readSummaryFile(baselinePath);
  } else if (baseSha) {
    baseline = measureBaseCoverage(repoRoot, baseSha);
  } else {
    throw new Error('BASE_SHA or BASELINE_SUMMARY is required');
  }

  return compareCoverage({ baseline, current });
}

function isDirectRun() {
  return Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
}

if (isDirectRun()) {
  try {
    const result = runCoverageGate({
      currentPath: process.env.CURRENT_SUMMARY,
      baselinePath: process.env.BASELINE_SUMMARY,
      baseSha: process.env.BASE_SHA,
    });

    for (const line of result.lines) {
      console.log(line);
    }

    if (!result.ok) {
      for (const error of result.errors) {
        console.error(error);
      }
      console.error('A drop in test coverage fails the pull request and blocks the merge.');
      process.exit(1);
    }

    console.log('Coverage held or rose versus the base branch. Coverage stays a report.');
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
