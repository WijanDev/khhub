import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readRepoFile(relativePath)) as Record<string, unknown>;
}

function installedVersion(packageName: string): string {
  const pkg = readJson(`node_modules/${packageName}/package.json`) as { version?: string };
  return pkg.version ?? '';
}

function satisfiesMinimum(version: string, minimum: string): boolean {
  const parse = (value: string) =>
    value
      .replace(/^[^\d]*/, '')
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const left = parse(version);
  const right = parse(minimum);
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    if ((left[index] ?? 0) > (right[index] ?? 0)) {
      return true;
    }
    if ((left[index] ?? 0) < (right[index] ?? 0)) {
      return false;
    }
  }
  return true;
}

function majorOf(rangeOrVersion: string): number {
  const match = rangeOrVersion.replace(/^[^\d]*/, '').match(/^(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

describe('KH-55 npm dependency and lockfile update', () => {
  it('moves Node to Active LTS 26 in nvmrc, engines, and CI', () => {
    const pkg = readJson('package.json') as {
      engines?: { node?: string };
    };
    const workflows = [
      '.github/workflows/ci.yml',
      '.github/workflows/auto-merge.yml',
      '.github/workflows/jira-key.yml',
      '.github/workflows/release-notes.yml',
      '.github/workflows/review-gate.yml',
    ];

    expect(readRepoFile('.nvmrc').trim()).toBe('26');
    expect(pkg.engines?.node).toBe('>=26.0.0');
    for (const workflow of workflows) {
      expect(readRepoFile(workflow)).toMatch(/node-version: 26/);
      expect(readRepoFile(workflow)).not.toMatch(/node-version: 24/);
    }
  });

  it('updates declared dependencies, confirmed majors, Zod, and Better Auth', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      overrides?: { zod?: string };
    };
    const lock = readJson('package-lock.json') as {
      packages?: Record<string, { version?: string }>;
    };

    expect(majorOf(pkg.devDependencies?.['@cloudflare/vite-plugin'] ?? '')).toBe(2);
    expect(majorOf(pkg.devDependencies?.['@cloudflare/workers-types'] ?? '')).toBe(5);
    expect(majorOf(pkg.devDependencies?.vitest ?? '')).toBe(5);
    expect(majorOf(pkg.devDependencies?.['@vitest/coverage-v8'] ?? '')).toBe(5);
    expect(majorOf(pkg.devDependencies?.['@vitest/ui'] ?? '')).toBe(5);
    expect(majorOf(pkg.devDependencies?.typescript ?? '')).toBe(7);
    expect(majorOf(pkg.devDependencies?.jsdom ?? '')).toBe(31);
    expect(majorOf(pkg.devDependencies?.['@types/node'] ?? '')).toBe(26);
    expect(majorOf(pkg.dependencies?.i18next ?? '')).toBe(27);
    expect(majorOf(pkg.dependencies?.['react-i18next'] ?? '')).toBe(18);
    expect(majorOf(pkg.dependencies?.['lucide-react'] ?? '')).toBe(1);
    expect(majorOf(pkg.dependencies?.['mailgun.js'] ?? '')).toBe(14);

    expect(satisfiesMinimum(pkg.dependencies?.zod ?? '', '4.6.6')).toBe(true);
    expect(satisfiesMinimum(pkg.overrides?.zod ?? '', '4.6.6')).toBe(true);
    expect(satisfiesMinimum(installedVersion('zod'), '4.6.6')).toBe(true);

    expect(satisfiesMinimum(pkg.dependencies?.['better-auth'] ?? '', '1.7.32')).toBe(true);
    expect(satisfiesMinimum(installedVersion('better-auth'), '1.7.32')).toBe(true);
    expect(satisfiesMinimum(lock.packages?.['node_modules/better-auth']?.version ?? '', '1.7.32')).toBe(
      true,
    );
  });

  it('keeps Wrangler on current stable 4.x and does not roll Start back', () => {
    const pkg = readJson('package.json') as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const lock = readJson('package-lock.json') as {
      packages?: Record<string, { version?: string }>;
    };

    expect(pkg.devDependencies?.wrangler).toMatch(/^\^?4\./);
    expect(satisfiesMinimum(lock.packages?.['node_modules/wrangler']?.version ?? '', '4.177.0')).toBe(
      true,
    );
    expect(pkg.dependencies?.['@tanstack/react-start']).not.toBe('1.168.0');
    expect(satisfiesMinimum(pkg.dependencies?.['@tanstack/react-start'] ?? '', '1.170.3')).toBe(true);
    expect(satisfiesMinimum(pkg.dependencies?.['@tanstack/react-router'] ?? '', '1.172.1')).toBe(true);
  });

  it('does not add a CI npm audit job, enable Dependabot, or adopt Vite+', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const pkg = readJson('package.json') as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(ci.match(/name: Dependency audit/g)?.length).toBe(1);
    expect(ci).toMatch(/npm-audit-report\.mjs/);
    expect(ci).not.toMatch(/npm audit fix/);
    expect(existsSync(join(repoRoot, '.github/dependabot.yml'))).toBe(false);
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(pkg.devDependencies?.['vite-plus']).toBeUndefined();
    expect(pkg.dependencies?.['vite-plus']).toBeUndefined();
    expect(readRepoFile('package.json')).not.toMatch(/vite-plus|vitest\/browser/);
  });

  it('adds Cloudflare plugin 2 config and keeps Wrangler D1 config', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const cloudflareConfig = readRepoFile('cloudflare.config.ts');

    expect(existsSync(join(repoRoot, 'cloudflare.config.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'wrangler.jsonc'))).toBe(true);
    expect(cloudflareConfig).toMatch(/from ['"]cf\/config['"]/);
    expect(cloudflareConfig).toMatch(/@tanstack\/react-start\/server-entry/);
    expect(cloudflareConfig).toMatch(/khhub-start-db/);
    expect(cloudflareConfig).toMatch(/local-khhub-start-cache/);
    expect(cloudflareConfig).toMatch(/khhub-start-storage/);
    expect(cloudflareConfig).toMatch(/AUTH_SECRET:\s*bindings\.secret\(\)/);
    expect(cloudflareConfig).toMatch(/RESEND_API_KEY:\s*bindings\.secret\(\)/);
    expect(cloudflareConfig).toMatch(/MAILGUN_API_KEY:\s*bindings\.secret\(\)/);
    expect(cloudflareConfig).toMatch(/UNOSEND_API_KEY:\s*bindings\.secret\(\)/);
    expect(ci).toMatch(/npx cf deploy --dry-run/);
    expect(ci).not.toMatch(/wrangler deploy/);
    expect(readRepoFile('.gitignore')).toMatch(/^\.cloudflare\/$/m);
    expect(readRepoFile('vite.config.ts')).toMatch(
      /persistState:\s*\{\s*path:\s*['"]\.wrangler\/state['"]\s*\}/,
    );
  });

  it('adds the Better Auth 1.7 account idToken column', () => {
    expect(readRepoFile('src/server/db/schema.ts')).toMatch(/idToken:\s*text\('id_token'\)/);
    expect(existsSync(join(repoRoot, 'migrations/0004_account_id_token.sql'))).toBe(true);
    expect(readRepoFile('migrations/0004_account_id_token.sql')).toMatch(/id_token/);
  });
});
