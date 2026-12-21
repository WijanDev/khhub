import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Env } from '../../src/server/env';
import { getUsersUseCases } from '../../src/server/users/users-use-cases';
import { getTenantsUseCases } from '../../src/server/tenants/tenants-use-cases';
import { getStorageUseCases } from '../../src/server/storage/storage-use-cases';
import { getCacheUseCases } from '../../src/server/cache/cache-use-cases';
import { GetAllUsersUseCase } from '../../src/server/users/application/use-cases/get-all-users.use-case';
import { GetAllTenantsUseCase } from '../../src/server/tenants/application/use-cases/get-all-tenants.use-case';
import { UploadAvatarUseCase } from '../../src/server/storage/application/use-cases/upload-avatar.use-case';
import { PurgeAllCacheUseCase } from '../../src/server/cache/application/use-cases/purge-all-cache.use-case';
import { createEmailServiceFromEnv } from '../../src/server/email/service';
import { createAuth, getAuth } from '../../src/server/auth/better-auth';
import { createDb } from '../../src/server/db';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function walkTsFiles(relativeDir: string): string[] {
  const absoluteDir = join(repoRoot, relativeDir);
  if (!existsSync(absoluteDir)) {
    return [];
  }

  const entries = readdirSync(absoluteDir);
  const files: string[] = [];
  for (const entry of entries) {
    const relativePath = join(relativeDir, entry);
    const absolutePath = join(repoRoot, relativePath);
    if (statSync(absolutePath).isDirectory()) {
      files.push(...walkTsFiles(relativePath));
    } else if (entry.endsWith('.ts')) {
      files.push(relativePath);
    }
  }
  return files;
}

function createMockEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: {} as Env['DB'],
    CACHE: {} as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'test',
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 'test-resend-key',
    AUTH_SECRET: 'test-secret',
    WEB_APP_URL: 'http://localhost:5173',
    ...overrides,
  };
}

describe('KH-023 port server domain off Hono Context', () => {
  it('places Drizzle, use cases, repositories, email, KV, R2, Env, and Better Auth under root src/server', () => {
    const required = [
      'src/server/env.ts',
      'src/server/db/schema.ts',
      'src/server/db/index.ts',
      'src/server/users/users-use-cases.ts',
      'src/server/users/application/use-cases/get-all-users.use-case.ts',
      'src/server/users/domain/repositories/user.repository.ts',
      'src/server/users/infrastructure/persistence/user.repository.ts',
      'src/server/tenants/tenants-use-cases.ts',
      'src/server/tenants/infrastructure/persistence/tenant.repository.ts',
      'src/server/tenants/infrastructure/persistence/tenant-repo.ts',
      'src/server/storage/storage-use-cases.ts',
      'src/server/storage/infrastructure/r2-storage.ts',
      'src/server/cache/cache-use-cases.ts',
      'src/server/cache/infrastructure/kv-cache.ts',
      'src/server/email/service.ts',
      'src/server/auth/better-auth.ts',
    ];

    for (const relativePath of required) {
      expect(existsSync(join(repoRoot, relativePath)), relativePath).toBe(true);
    }
  });

  it('constructs factories from Env without Hono Context', () => {
    const usersFactory = readRepoFile('src/server/users/users-use-cases.ts');
    const tenantsFactory = readRepoFile('src/server/tenants/tenants-use-cases.ts');
    const storageFactory = readRepoFile('src/server/storage/storage-use-cases.ts');
    const cacheFactory = readRepoFile('src/server/cache/cache-use-cases.ts');

    expect(usersFactory).toContain('export const getUsersUseCases = (env: Env)');
    expect(tenantsFactory).toContain('export const getTenantsUseCases = (env: Env)');
    expect(storageFactory).toContain('export const getStorageUseCases = (env: Env)');
    expect(cacheFactory).toContain('export const getCacheUseCases = (env: Env)');

    for (const source of [usersFactory, tenantsFactory, storageFactory, cacheFactory]) {
      expect(source).not.toMatch(/from ['"]hono['"]/);
      expect(source).not.toContain('Context');
    }
  });

  it('returns the same use-case classes the Hono routers use today', () => {
    const env = createMockEnv();
    const users = getUsersUseCases(env);
    const tenants = getTenantsUseCases(env);
    const storage = getStorageUseCases(env);
    const cache = getCacheUseCases(env);

    expect(users.getAllUsers).toBeInstanceOf(GetAllUsersUseCase);
    expect(tenants.getAllTenants).toBeInstanceOf(GetAllTenantsUseCase);
    expect(storage.uploadAvatar).toBeInstanceOf(UploadAvatarUseCase);
    expect(cache.purgeAllCache).toBeInstanceOf(PurgeAllCacheUseCase);
    expect(typeof createDb).toBe('function');
    expect(typeof createAuth).toBe('function');
    expect(typeof getAuth).toBe('function');
  });

  it('keeps src/server free of Hono imports and module-scope secret reads', () => {
    const files = walkTsFiles('src/server');
    expect(files.length).toBeGreaterThan(0);

    for (const relativePath of files) {
      const source = readRepoFile(relativePath);
      expect(source, relativePath).not.toMatch(/from ['"]hono(?:\/[^'"]*)?['"]/);
      expect(source, relativePath).not.toContain('cloudflare:workers');
      expect(source, relativePath).not.toMatch(/process\.env/);
      expect(source, relativePath).not.toMatch(/import\.meta\.env/);
    }
  });

  it('still fails email setup when the provider API key is missing', () => {
    expect(() =>
      createEmailServiceFromEnv(
        createMockEnv({
          EMAIL_PROVIDER: 'resend',
          RESEND_API_KEY: undefined,
        }),
      ),
    ).toThrow('RESEND_API_KEY is required when EMAIL_PROVIDER is resend');
  });

  it('keeps apps/api domain modules as re-exports of root src/server', () => {
    const shim = readRepoFile('apps/api/src/features/users/application/use-cases/get-all-users.use-case.ts');
    expect(shim).toContain('src/server/users/application/use-cases/get-all-users.use-case');

    const usersFactory = readRepoFile('apps/api/src/features/users/application/use-cases/users-use-cases.ts');
    expect(usersFactory).toContain('getUsersUseCases');
    expect(usersFactory).toContain('c.env');
  });

  it('does not add extra Start JSON routes, Hono routes, or a public deploy script', () => {
    const rootPackage = JSON.parse(readRepoFile('package.json')) as {
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
    };
    expect(rootPackage.scripts?.deploy).toBeUndefined();
    expect(rootPackage.dependencies?.hono).toBeUndefined();
    expect(rootPackage.dependencies?.['@khhub/api']).toBeUndefined();

    const wrangler = readRepoFile('wrangler.jsonc');
    expect(wrangler).toContain('d1_databases');
    expect(wrangler).toContain('kv_namespaces');
    expect(wrangler).toContain('r2_buckets');

    const startIndex = readRepoFile('src/routes/_public.index.tsx');
    expect(startIndex).not.toContain('createServerFn');

    const apiIndex = readRepoFile('apps/api/src/index.ts');
    expect(apiIndex).toContain(".route('/users', usersRoutes)");
    expect(apiIndex).not.toContain('authMiddleware');

    const authMiddleware = readRepoFile('apps/api/src/shared/infrastructure/http/middleware/auth.ts');
    expect(authMiddleware).toContain('createMiddleware');
    expect(readRepoFile('apps/api/src/index.ts')).not.toContain('requireAuth');
  });
});
