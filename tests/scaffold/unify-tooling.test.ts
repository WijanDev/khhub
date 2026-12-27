import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';
import { getStartAuth } from '../../src/server/auth/better-auth';
import type { Env } from '../../src/server/env';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function readJson(relativePath: string): Record<string, unknown> {
  return JSON.parse(readRepoFile(relativePath)) as Record<string, unknown>;
}

function stripJsonc(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules') {
      continue;
    }
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function sourceFiles(relativeDir: string): string[] {
  return collectFiles(join(repoRoot, relativeDir)).filter((file) =>
    /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(file),
  );
}

describe('KH-029 unify local tooling and delete workspaces', () => {
  it('points root scripts at the Start app and drops workspaces and Turbo', () => {
    const pkg = readJson('package.json') as {
      workspaces?: string[];
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkg.workspaces).toBeUndefined();
    expect(pkg.scripts?.dev).toBe('vp dev --port 3000');
    expect(pkg.scripts?.build).toBe('vp build');
    expect(pkg.scripts?.test).toMatch(/vp test/);
    expect(pkg.scripts?.typecheck).toBe('tsc --noEmit');
    expect(pkg.scripts?.['db:migrate']).toBe(
      'wrangler d1 migrations apply khhub-start-db --local',
    );
    expect(pkg.scripts?.['dev:api']).toBeUndefined();
    expect(pkg.scripts?.['dev:web']).toBeUndefined();
    expect(pkg.scripts?.['build:api']).toBeUndefined();
    expect(pkg.scripts?.['build:web']).toBeUndefined();
    expect(pkg.scripts?.['test:api']).toBeUndefined();
    expect(pkg.scripts?.['test:web']).toBeUndefined();
    expect(pkg.scripts?.['db:migrate:prod']).toBeUndefined();
    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(JSON.stringify(pkg.scripts)).not.toMatch(/turbo/);
    expect(pkg.dependencies?.['@khhub/shared']).toBeUndefined();
    expect(pkg.dependencies?.['@tanstack/react-start']).toBe('1.170.3');
    expect(pkg.devDependencies?.['vite-plus']).toBeTruthy();
    expect(pkg.devDependencies?.['@vitest/coverage-v8']).toBeTruthy();
    expect(pkg.devDependencies?.['drizzle-kit']).toBeTruthy();
    expect(pkg.devDependencies?.turbo).toBeUndefined();
  });

  it('runs one root Vitest config against tests/', () => {
    const rootVitest = readRepoFile('vitest.config.ts');

    expect(rootVitest).not.toMatch(/apps\/\*/);
    expect(rootVitest).not.toMatch(/packages\/\*/);
    expect(existsSync(join(repoRoot, 'tests/vitest.config.ts'))).toBe(true);
    expect(readRepoFile('tests/vitest.config.ts')).toMatch(/include:/);
  });

  it('removes apps, packages, Turbo, and leftover Hono imports', () => {
    expect(existsSync(join(repoRoot, 'apps'))).toBe(false);
    expect(existsSync(join(repoRoot, 'packages'))).toBe(false);
    expect(existsSync(join(repoRoot, 'turbo.json'))).toBe(false);

    const files = [...sourceFiles('src'), ...sourceFiles('tests')];
    const source = files.map((file) => readFileSync(file, 'utf8')).join('\n');

    expect(files.length).toBeGreaterThan(0);
    expect(source).not.toMatch(/from ['"]hono(?:\/[^'"]*)?['"]/);
    expect(source).not.toMatch(/from ['"]hono\/client['"]/);
    expect(source).not.toMatch(/from ['"]@hono\/zod-validator['"]/);
    expect(source).not.toMatch(/from ['"]@khhub\/api['"]/);
    expect(source).not.toMatch(/from ['"]@khhub\/shared['"]/);
    expect(readRepoFile('src/features/auth/presentation/pages/signin.tsx')).toMatch(
      /from ['"]@shared(?:\/[^'"]*)?['"]|from ['"]@\/shared(?:\/[^'"]*)?['"]/,
    );
    expect(readRepoFile('src/features/auth/presentation/pages/signup.tsx')).toMatch(
      /from ['"]@shared(?:\/[^'"]*)?['"]|from ['"]@\/shared(?:\/[^'"]*)?['"]/,
    );
  });

  it('keeps one Wrangler config with D1, KV, R2, and root migrations', () => {
    const wranglerFiles = collectFiles(repoRoot).filter((file) => {
      const relative = file.replaceAll('\\', '/').replace(`${repoRoot}/`, '');
      return (
        !relative.startsWith('node_modules/') &&
        /(?:^|\/)wrangler\.(jsonc?|toml)$/.test(relative)
      );
    });
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      d1_databases?: Array<{
        binding?: string;
        database_name?: string;
        migrations_dir?: string;
      }>;
      kv_namespaces?: Array<{ binding?: string; id?: string }>;
      r2_buckets?: Array<{ binding?: string; bucket_name?: string }>;
    };

    expect(wranglerFiles.map((file) => file.replace(`${repoRoot}/`, ''))).toEqual([
      'wrangler.jsonc',
    ]);
    expect(wrangler.d1_databases).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          binding: 'DB',
          database_name: 'khhub-start-db',
          migrations_dir: 'migrations',
        }),
      ]),
    );
    expect(wrangler.kv_namespaces).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ binding: 'CACHE', id: 'local-khhub-start-cache' }),
      ]),
    );
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          binding: 'STORAGE',
          bucket_name: 'khhub-start-storage',
        }),
      ]),
    );
    expect(existsSync(join(repoRoot, 'migrations/0001_initial_schema.sql'))).toBe(true);
    expect(existsSync(join(repoRoot, 'migrations/0002_better_auth.sql'))).toBe(true);
    expect(existsSync(join(repoRoot, 'migrations/0003_auth_timestamps.sql'))).toBe(true);
    expect(existsSync(join(repoRoot, 'drizzle.config.ts'))).toBe(true);
    expect(readRepoFile('drizzle.config.ts')).toMatch(/src\/server\/db\/schema\.ts/);
    expect(readRepoFile('drizzle.config.ts')).toMatch(/migrations/);
    expect(readRepoFile('drizzle.config.ts')).not.toMatch(/d1-http/);
  });

  it('documents root .wrangler state and does not start ports 5173 or 8787', () => {
    const docs = [
      'README.md',
      'AGENTS.md',
      'docs/docs.md',
      'docs/stack/infra.md',
      'docs/stack/database.md',
      'docs/stack/monorepo.md',
    ]
      .map((path) => readRepoFile(path))
      .join('\n');

    expect(docs).toMatch(/\.wrangler/);
    expect(docs).toMatch(/khhub-start-db/);
    expect(docs).toMatch(/localhost:3000|port 3000/);
    expect(docs).not.toMatch(/localhost:5173/);
    expect(docs).not.toMatch(/localhost:8787/);
    expect(docs).not.toMatch(/port 5173/);
    expect(docs).not.toMatch(/port 8787/);
  });

  it('stops CI from building @khhub/shared and points Sonar at the root tree', () => {
    const ci = readRepoFile('.github/workflows/ci.yml');
    const sonar = readRepoFile('sonar-project.properties');

    expect(ci).toMatch(/npm ci/);
    expect(ci).not.toMatch(/@khhub\/shared/);
    expect(ci).toMatch(/npm run test:coverage/);
    expect(ci).not.toMatch(/eslint/);
    expect(ci).toMatch(/name: Typecheck/);
    expect(ci).toMatch(/npm run typecheck/);
    expect(sonar).toMatch(/sonar\.sources=src/);
    expect(sonar).toMatch(/sonar\.tests=tests/);
    expect(sonar).not.toMatch(/apps\/api/);
    expect(sonar).not.toMatch(/apps\/web/);
    expect(sonar).not.toMatch(/packages\/shared/);
  });

  it('keeps the Start server-function and server-route boundary', () => {
    expect(readRepoFile('src/features/public/presentation/pages/home.tsx')).toMatch(
      /from ['"]@\/functions\/hello['"]/,
    );
    expect(readRepoFile('src/shared/infrastructure/lib/queries/users.ts')).toMatch(
      /from ['"]@\/functions\//,
    );
    expect(readRepoFile('src/shared/infrastructure/lib/queries/tenants.ts')).toMatch(
      /from ['"]@\/functions\//,
    );
    expect(existsSync(join(repoRoot, 'src/routes/api/auth/$.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
    expect(existsSync(join(repoRoot, 'src/routes/health.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/health.ts'))).toBe(false);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
  });

  it('ports unique server-domain unit tests into tests/', () => {
    expect(existsSync(join(repoRoot, 'tests/server/email/service.test.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tests/server/cache/kv-cache.test.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tests/server/storage/r2-storage.test.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tests/server/db/schema.test.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tests/server/db/index.test.ts'))).toBe(true);
    expect(existsSync(join(repoRoot, 'tests/server/tenants/tenant-repo.test.ts'))).toBe(true);
  });

  it('drops getAuth and the development AUTH_SECRET fallback', () => {
    const authSource = readRepoFile('src/server/auth/better-auth.ts');

    expect(authSource).not.toMatch(/export function getAuth/);
    expect(authSource).not.toMatch(/development-secret-change-in-production/);
    expect(authSource).toMatch(/export function getStartAuth/);
    expect(() =>
      getStartAuth(
        {
          DB: {} as Env['DB'],
          ENVIRONMENT: 'development',
          EMAIL_PROVIDER: 'resend',
          RESEND_API_KEY: 'test-resend-key',
          AUTH_SECRET: undefined,
          WEB_APP_URL: 'http://localhost:3000',
        },
        'http://localhost:3000/api/auth/get-session',
      ),
    ).toThrow(/AUTH_SECRET/);
  });

  it('does not add hosting, membership, storage UI, or a cache-purge prefix fix', () => {
    const pkg = readJson('package.json') as { scripts?: Record<string, string> };
    const kvCache = readRepoFile('src/server/cache/infrastructure/kv-cache.ts');

    expect(pkg.scripts?.deploy).toBeUndefined();
    expect(existsSync(join(repoRoot, 'src/features/storage'))).toBe(false);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
    expect(kvCache).toMatch(/purgeByType/);
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/khhub\.app/);
  });
});
