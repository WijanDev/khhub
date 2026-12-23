import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  formatNpmAuditSummary,
  parseNpmAuditJson,
} from '../../scripts/npm-audit-report.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

const sampleAudit = {
  metadata: {
    vulnerabilities: {
      info: 0,
      low: 1,
      moderate: 2,
      high: 3,
      critical: 4,
      total: 10,
    },
  },
  vulnerabilities: {
    axios: { severity: 'high' },
    vite: { severity: 'critical' },
  },
};

describe('KH-48 dependency vulnerability CI', () => {
  it('reports dependency vulnerabilities with npm audit in CI', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(ci).toMatch(/name: Dependency audit/);
    expect(ci).toMatch(/npm audit/);
    expect(ci).toMatch(/npm-audit-report\.mjs/);
  });

  it('reports findings without upgrading packages or changing required checks', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');

    expect(ci).not.toMatch(/npm audit fix/);
    expect(ci).not.toMatch(/dependabot/i);
    expect(ruleset).not.toMatch(/Dependency audit/);
    expect(mergePolicy).not.toMatch(/Dependency audit/);
  });

  it('formats a successful npm audit report, including a tree with findings', () => {
    const report = parseNpmAuditJson(JSON.stringify(sampleAudit));
    const summary = formatNpmAuditSummary(report);

    expect(summary).toMatch(/total: 10/);
    expect(summary).toMatch(/critical: 4/);
    expect(summary).toMatch(/high: 3/);
    expect(summary).toMatch(/axios: high/);
    expect(summary).toMatch(/vite: critical/);
  });

  it('rejects npm audit output that is not a vulnerability report', () => {
    expect(() => parseNpmAuditJson('not-json')).toThrow(/vulnerability report/i);
    expect(() => parseNpmAuditJson('{"error":"network"}')).toThrow(/vulnerability report/i);
  });

  it('documents that CI reports dependency vulnerabilities with npm audit', () => {
    const testing = readRepoFile('docs/stack/testing.md');
    const monorepo = readRepoFile('docs/stack/monorepo.md');
    const security = readRepoFile('docs/architecture/security.md');

    expect(testing).toMatch(/Dependency audit/);
    expect(testing).toMatch(/npm audit/);
    expect(monorepo).toMatch(/npm audit|Dependency audit/);
    expect(security).toMatch(/npm audit/);
  });
});
