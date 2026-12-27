import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

describe('KH-47 Worker bundle CI', () => {
  it('builds the Cloudflare Worker bundle with Vite and cf', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');

    expect(ci).toMatch(/name: Worker bundle/);
    expect(ci).toMatch(/npm run build/);
    expect(ci).toMatch(/npx cf deploy --dry-run/);
    expect(ci.indexOf('npm run build')).toBeLessThan(ci.indexOf('npx cf deploy --dry-run'));
  });

  it('fails the Worker bundle job without deploying or starting a Node server', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const workerJob = ci.slice(ci.indexOf('Worker bundle'));

    expect(workerJob).toMatch(/npx cf deploy --dry-run/);
    expect(ci).not.toMatch(/cf deploy(?! --dry-run)/);
    expect(ci).not.toMatch(/wrangler deploy/);
    expect(ci).not.toMatch(/CLOUDFLARE_API_TOKEN/);
    expect(ci).not.toMatch(/node dist/);
    expect(ci).not.toMatch(/node \.output/);
    expect(ci).not.toMatch(/npm start/);
    expect(ci).not.toMatch(/nitro/i);
  });

  it('stays separate from KH-27 lint work and does not change required checks', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const ruleset = readRepoFile('.github/rulesets/development-shield.json');
    const mergePolicy = readRepoFile('scripts/merge-policy.mjs');

    expect(ci).not.toMatch(/eslint/);
    expect(ruleset).not.toMatch(/Worker bundle/);
    expect(mergePolicy).not.toMatch(/Worker bundle/);
  });

  it('documents that CI builds the Worker bundle and still skips lint', () => {
    const testing = readRepoFile('docs/stack/testing.md');
    const monorepo = readRepoFile('docs/stack/monorepo.md');

    expect(testing).toMatch(/Worker bundle/);
    expect(testing).toMatch(/npm run build/);
    expect(testing).toMatch(/cf deploy --dry-run/);
    expect(testing).toMatch(/does \*\*not\*\* run lint/i);
    expect(testing).not.toMatch(/does \*\*not\*\* run lint or a production build/);
    expect(monorepo).toMatch(/Worker bundle|vite build/);
  });
});
