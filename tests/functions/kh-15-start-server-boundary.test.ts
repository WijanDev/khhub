import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
}

function collectFiles(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }

  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

function createStartEnv(): Env {
  return {
    DB: {} as Env['DB'],
    CACHE: {} as Env['CACHE'],
    STORAGE: {} as Env['STORAGE'],
    ENVIRONMENT: 'development',
    EMAIL: { send: async () => ({ messageId: 'test-message' }) },
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
  };
}

const getSession = vi.fn();
vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession },
  })),
}));

const storageUseCases = {
  uploadTenantFile: { execute: vi.fn() },
  listTenantFiles: { execute: vi.fn() },
  getFileInfo: { execute: vi.fn() },
  downloadFile: { execute: vi.fn() },
  deleteFile: { execute: vi.fn() },
  uploadAvatar: { execute: vi.fn() },
  getAvatar: { execute: vi.fn() },
  deleteAvatar: { execute: vi.fn() },
};

vi.mock('../../src/server/storage/storage-use-cases', () => ({
  getStorageUseCases: vi.fn(() => storageUseCases),
}));

const privateServerFunctions = [
  'src/functions/users.ts',
  'src/functions/tenants.ts',
  'src/functions/cache.ts',
] as const;

const privateServerFnExports = [
  'listUsers',
  'getUser',
  'updateUser',
  'deleteUser',
  'addUserToTenant',
  'updateUserRole',
  'removeUserFromTenant',
  'purgeUsersCache',
  'listTenants',
  'getTenant',
  'createTenant',
  'updateTenant',
  'deleteTenant',
  'listTenantConnections',
  'createTenantConnection',
  'updateTenantConnection',
  'deleteTenantConnection',
  'purgeCache',
  'purgeCacheByType',
] as const;

describe('KH-15 Start server boundary inventory', () => {
  it('attaches admin session middleware to every private server function', () => {
    for (const file of privateServerFunctions) {
      const source = readRepoFile(file);
      expect(source, file).toMatch(/adminMiddleware/);
      const exports = [...source.matchAll(/export const (\w+) = createServerFn/g)].map(
        (match) => match[1],
      );
      expect(exports.length, file).toBeGreaterThan(0);
      for (const name of exports) {
        const block = source.slice(source.indexOf(`export const ${name}`));
        expect(block, `${file} ${name}`).toMatch(/\.middleware\(\[adminMiddleware\]\)/);
      }
    }

    const hello = readRepoFile('src/functions/hello.ts');
    expect(hello).toMatch(/export const getHello = createServerFn/);
    expect(hello).not.toMatch(/adminMiddleware|requireAdminSession|getSession/);
  });

  it('lists every private server function export', () => {
    const source = privateServerFunctions.map((file) => readRepoFile(file)).join('\n');
    for (const name of privateServerFnExports) {
      expect(source).toMatch(new RegExp(`export const ${name} = createServerFn`));
    }
  });

  it('requires a session on every storage server route and membership on tenant files', () => {
    const routeFiles = collectFiles(join(repoRoot, 'src/routes/api/storage')).filter((file) =>
      file.endsWith('.ts'),
    );
    expect(routeFiles.length).toBeGreaterThan(0);

    for (const file of routeFiles) {
      const source = readFileSync(file, 'utf8');
      expect(source, file).toMatch(/storageSessionMiddleware/);
    }

    expect(readRepoFile('src/functions/storage.server.ts')).toMatch(/requireActiveTenantMembership/);
    expect(readRepoFile('src/functions/storage.server.ts')).toMatch(/requireTenantMutation/);

    const avatar = readRepoFile('src/routes/api/storage/users/$userId/avatar.ts');
    expect(avatar).toMatch(/storageSessionMiddleware/);
    expect(avatar).not.toMatch(/storageAdminMiddleware/);
  });

  it('keeps route beforeLoad as UX only', () => {
    expect(readRepoFile('src/routes/app.tsx')).toMatch(/beforeLoad/);
    expect(readRepoFile('src/functions/users.ts')).toMatch(/adminMiddleware/);
    expect(readRepoFile('src/routes/api/storage/tenants/$tenantId/files/index.ts')).toMatch(
      /storageSessionMiddleware/,
    );
  });
});

describe('KH-15 handlers without cookies', () => {
  beforeEach(() => {
    getSession.mockReset();
    vi.clearAllMocks();
  });

  it('rejects admin session checks when the request has no cookie', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue(null);

    await expect(
      requireAdminSession(createStartEnv(), new Request('http://localhost:3000/_serverFn/listUsers')),
    ).rejects.toThrow(/Unauthorized|session/i);
    expect(getSession).toHaveBeenCalledWith({ headers: expect.any(Headers) });
  });

  it('rejects banned and non-admin sessions on admin operations', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');

    getSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', banned: true },
      session: { id: 'session-banned' },
    });
    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers', {
          headers: { cookie: 'session=banned' },
        }),
      ),
    ).rejects.toThrow(/Forbidden|banned/i);

    getSession.mockResolvedValue({
      user: { id: 'user-1', role: 'user', banned: false },
      session: { id: 'session-user' },
    });
    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers', {
          headers: { cookie: 'session=user' },
        }),
      ),
    ).rejects.toThrow(/Forbidden|admin/i);
  });

  it('returns no storage data when handlers are called without cookies', async () => {
    const handlers = await import('../../src/functions/storage.server');
    getSession.mockResolvedValue(null);
    const env = createStartEnv();
    const request = new Request('http://localhost:3000/api/storage/tenants/tenant-1/files');

    const responses = await Promise.all([
      handlers.listTenantFilesHandler(env, request, { tenantId: 'tenant-1' }),
      handlers.uploadTenantFileHandler(env, request, { tenantId: 'tenant-1' }),
      handlers.getTenantFileInfoHandler(env, request, {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/a.txt',
      }),
      handlers.downloadTenantFileHandler(env, request, {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/a.txt',
      }),
      handlers.deleteTenantFileHandler(env, request, {
        tenantId: 'tenant-1',
        key: 'tenants/tenant-1/files/a.txt',
      }),
      handlers.downloadAvatarHandler(
        env,
        new Request('http://localhost:3000/api/storage/users/user-1/avatar'),
        { userId: 'user-1' },
      ),
      handlers.uploadAvatarHandler(
        env,
        new Request('http://localhost:3000/api/storage/users/user-1/avatar', { method: 'POST' }),
        { userId: 'user-1' },
      ),
      handlers.deleteAvatarHandler(
        env,
        new Request('http://localhost:3000/api/storage/users/user-1/avatar', { method: 'DELETE' }),
        { userId: 'user-1' },
      ),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(await response.text()).toMatch(/Unauthorized/);
    }

    expect(storageUseCases.listTenantFiles.execute).not.toHaveBeenCalled();
    expect(storageUseCases.uploadTenantFile.execute).not.toHaveBeenCalled();
    expect(storageUseCases.getFileInfo.execute).not.toHaveBeenCalled();
    expect(storageUseCases.downloadFile.execute).not.toHaveBeenCalled();
    expect(storageUseCases.deleteFile.execute).not.toHaveBeenCalled();
    expect(storageUseCases.getAvatar.execute).not.toHaveBeenCalled();
    expect(storageUseCases.uploadAvatar.execute).not.toHaveBeenCalled();
    expect(storageUseCases.deleteAvatar.execute).not.toHaveBeenCalled();
  });
});
