import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../src/server/env';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

function readRepoFile(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), 'utf8');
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
    EMAIL_PROVIDER: 'resend',
    RESEND_API_KEY: 'test-resend-key',
    AUTH_SECRET: 'start-worker-secret-at-least-32-chars',
    WEB_APP_URL: 'http://localhost:3000',
  };
}

const getSession = vi.fn();
const getStartAuth = vi.fn(() => ({
  api: { getSession },
}));

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth,
}));

const usersUseCases = {
  getAllUsers: { execute: vi.fn() },
  getUserById: { execute: vi.fn() },
  updateUser: { execute: vi.fn() },
  deleteUser: { execute: vi.fn() },
  addUserToTenant: { execute: vi.fn() },
  updateUserRole: { execute: vi.fn() },
  removeUserFromTenant: { execute: vi.fn() },
  purgeUsersCache: { execute: vi.fn() },
};

const tenantsUseCases = {
  getAllTenants: { execute: vi.fn() },
  getTenantById: { execute: vi.fn() },
  createTenant: { execute: vi.fn() },
  updateTenant: { execute: vi.fn() },
  deleteTenant: { execute: vi.fn() },
  getConnections: { execute: vi.fn() },
  createConnection: { execute: vi.fn() },
  updateConnection: { execute: vi.fn() },
  deleteConnection: { execute: vi.fn() },
};

const cacheUseCases = {
  purgeAllCache: { execute: vi.fn() },
  purgeCacheByType: { execute: vi.fn() },
};

const getUsersUseCases = vi.fn(() => usersUseCases);
const getTenantsUseCases = vi.fn(() => tenantsUseCases);
const getCacheUseCases = vi.fn(() => cacheUseCases);

vi.mock('../../src/server/users/users-use-cases', () => ({
  getUsersUseCases,
}));

vi.mock('../../src/server/tenants/tenants-use-cases', () => ({
  getTenantsUseCases,
}));

vi.mock('../../src/server/cache/cache-use-cases', () => ({
  getCacheUseCases,
}));

const sampleUser = {
  id: 'user-1',
  name: 'Ada',
  email: 'ada@example.com',
  role: 'admin',
  banned: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

const sampleConnection = {
  id: 'conn-1',
  tenantId: 'tenant-1',
  name: 'Primary',
  dbType: 'postgresql',
  connectionString: 'postgres://secret-user:secret-pass@localhost/db',
  isPrimary: true,
  status: 'active',
  createdAt: '2026-01-01',
  updatedAt: '2026-01-01',
};

describe('KH-026 admin session gate', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('rejects a missing session and returns no data', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue(null);

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers'),
      ),
    ).rejects.toThrow(/Unauthorized|session/i);
  });

  it('rejects a banned user', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'user-1', role: 'admin', banned: true },
      session: { id: 'session-1' },
    });

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers', {
          headers: { cookie: 'session=banned' },
        }),
      ),
    ).rejects.toThrow(/Forbidden|banned/i);
  });

  it('rejects a signed-in user whose role is not admin', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'user-2', role: 'user', banned: false },
      session: { id: 'session-2' },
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

  it('loads the session from request headers through getStartAuth', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    const session = {
      user: { id: 'admin-1', role: 'admin', banned: false },
      session: { id: 'session-admin' },
    };
    getSession.mockResolvedValue(session);
    const request = new Request('http://localhost:3000/_serverFn/listUsers', {
      headers: { cookie: 'better-auth.session_token=admin' },
    });

    await expect(requireAdminSession(createStartEnv(), request)).resolves.toEqual(session);
    expect(getStartAuth).toHaveBeenCalledWith(expect.anything(), request.url);
    expect(getSession).toHaveBeenCalledWith({ headers: request.headers });
  });
});

describe('KH-026 connection-string redaction', () => {
  it('omits connectionString from tenant detail, list, create, and update payloads', async () => {
    const { omitConnectionString, omitTenantConnectionStrings } = await import(
      '../../src/functions/redact'
    );

    expect(omitConnectionString(sampleConnection)).not.toHaveProperty('connectionString');
    expect(omitConnectionString(sampleConnection).name).toBe('Primary');

    const tenant = omitTenantConnectionStrings({
      id: 'tenant-1',
      name: 'Acme',
      connections: [sampleConnection],
    });
    expect(tenant.connections?.[0]).not.toHaveProperty('connectionString');
    expect(JSON.stringify(tenant)).not.toContain('secret-pass');
  });
});

describe('KH-026 server-function handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists users through getUsersUseCases and serializes dates', async () => {
    const { listUsersHandler } = await import('../../src/functions/users.server');
    usersUseCases.getAllUsers.execute.mockResolvedValue([sampleUser]);
    const env = createStartEnv();

    const result = await listUsersHandler(env);

    expect(getUsersUseCases).toHaveBeenCalledWith(env);
    expect(result.users[0]?.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(result.users[0]?.email).toBe('ada@example.com');
  });

  it('fails a missing user without returning another record', async () => {
    const { getUserHandler } = await import('../../src/functions/users.server');
    usersUseCases.getUserById.execute.mockResolvedValue(null);

    await expect(getUserHandler(createStartEnv(), { id: 'missing' })).rejects.toThrow(/not found/i);
  });

  it('deletes a user through the existing factory', async () => {
    const { deleteUserHandler } = await import('../../src/functions/users.server');
    usersUseCases.deleteUser.execute.mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.com',
      name: 'Ada',
    });

    const result = await deleteUserHandler(createStartEnv(), { id: 'user-1' });
    expect(usersUseCases.deleteUser.execute).toHaveBeenCalledWith('user-1');
    expect(result.user.id).toBe('user-1');
  });

  it('covers the remaining users JSON operations through the factory', async () => {
    const handlers = await import('../../src/functions/users.server');
    usersUseCases.updateUser.execute.mockResolvedValue(sampleUser);
    usersUseCases.addUserToTenant.execute.mockResolvedValue({ id: 'membership-1' });
    usersUseCases.updateUserRole.execute.mockResolvedValue({ id: 'membership-1', role: 'admin' });
    usersUseCases.removeUserFromTenant.execute.mockResolvedValue({ id: 'membership-1' });
    usersUseCases.purgeUsersCache.execute.mockResolvedValue(3);

    await handlers.updateUserHandler(createStartEnv(), { id: 'user-1', name: 'Ada Lovelace' });
    await handlers.addUserToTenantHandler(createStartEnv(), {
      id: 'user-1',
      tenant_id: 'tenant-1',
      role: 'member',
    });
    await handlers.updateUserRoleHandler(createStartEnv(), {
      id: 'user-1',
      tenantId: 'tenant-1',
      role: 'admin',
    });
    await handlers.removeUserFromTenantHandler(createStartEnv(), {
      id: 'user-1',
      tenantId: 'tenant-1',
    });
    await handlers.purgeUsersCacheHandler(createStartEnv());

    expect(getUsersUseCases).toHaveBeenCalled();
    expect(usersUseCases.updateUser.execute).toHaveBeenCalled();
    expect(usersUseCases.addUserToTenant.execute).toHaveBeenCalledWith('user-1', 'tenant-1', 'member');
    expect(usersUseCases.updateUserRole.execute).toHaveBeenCalledWith('user-1', 'tenant-1', 'admin');
    expect(usersUseCases.removeUserFromTenant.execute).toHaveBeenCalledWith('user-1', 'tenant-1');
    expect(usersUseCases.purgeUsersCache.execute).toHaveBeenCalled();
  });

  it('lists tenants through getTenantsUseCases', async () => {
    const { listTenantsHandler } = await import('../../src/functions/tenants.server');
    tenantsUseCases.getAllTenants.execute.mockResolvedValue([{ id: 'tenant-1', name: 'Acme' }]);

    const result = await listTenantsHandler(createStartEnv());
    expect(getTenantsUseCases).toHaveBeenCalled();
    expect(result.tenants[0]?.name).toBe('Acme');
  });

  it('omits connectionString from tenant detail and connection reads while still storing create input', async () => {
    const handlers = await import('../../src/functions/tenants.server');
    tenantsUseCases.getTenantById.execute.mockResolvedValue({
      id: 'tenant-1',
      name: 'Acme',
      connections: [sampleConnection],
    });
    tenantsUseCases.getConnections.execute.mockResolvedValue([sampleConnection]);
    tenantsUseCases.createConnection.execute.mockResolvedValue(sampleConnection);
    tenantsUseCases.updateConnection.execute.mockResolvedValue(sampleConnection);

    const detail = await handlers.getTenantHandler(createStartEnv(), { id: 'tenant-1' });
    const list = await handlers.listTenantConnectionsHandler(createStartEnv(), { id: 'tenant-1' });
    const created = await handlers.createTenantConnectionHandler(createStartEnv(), {
      id: 'tenant-1',
      name: 'Primary',
      db_type: 'postgresql',
      connection_string: sampleConnection.connectionString,
      is_primary: true,
    });
    const updated = await handlers.updateTenantConnectionHandler(createStartEnv(), {
      id: 'tenant-1',
      connectionId: 'conn-1',
      connection_string: sampleConnection.connectionString,
    });

    expect(JSON.stringify(detail)).not.toContain('connectionString');
    expect(JSON.stringify(list)).not.toContain('connectionString');
    expect(JSON.stringify(created)).not.toContain('connectionString');
    expect(JSON.stringify(updated)).not.toContain('connectionString');
    expect(tenantsUseCases.createConnection.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        connectionString: sampleConnection.connectionString,
      }),
    );
  });

  it('fails a missing tenant without returning another tenant', async () => {
    const { getTenantHandler } = await import('../../src/functions/tenants.server');
    tenantsUseCases.getTenantById.execute.mockResolvedValue(undefined);

    await expect(getTenantHandler(createStartEnv(), { id: 'missing' })).rejects.toThrow(/not found/i);
  });

  it('covers tenant create, update, and delete through the factory', async () => {
    const handlers = await import('../../src/functions/tenants.server');
    tenantsUseCases.createTenant.execute.mockResolvedValue({ id: 'tenant-2', name: 'New' });
    tenantsUseCases.updateTenant.execute.mockResolvedValue({ id: 'tenant-2', name: 'Renamed' });
    tenantsUseCases.deleteTenant.execute.mockResolvedValue({ id: 'tenant-2', name: 'Renamed' });
    tenantsUseCases.deleteConnection.execute.mockResolvedValue(sampleConnection);

    await handlers.createTenantHandler(createStartEnv(), { name: 'New Co', slug: 'new-co' });
    await handlers.updateTenantHandler(createStartEnv(), { id: 'tenant-2', name: 'Renamed' });
    await handlers.deleteTenantHandler(createStartEnv(), { id: 'tenant-2' });
    const deleted = await handlers.deleteTenantConnectionHandler(createStartEnv(), {
      id: 'tenant-1',
      connectionId: 'conn-1',
    });

    expect(tenantsUseCases.createTenant.execute).toHaveBeenCalled();
    expect(tenantsUseCases.updateTenant.execute).toHaveBeenCalled();
    expect(tenantsUseCases.deleteTenant.execute).toHaveBeenCalledWith('tenant-2');
    expect(JSON.stringify(deleted)).not.toContain('connectionString');
  });

  it('purges cache through getCacheUseCases and rejects an invalid type', async () => {
    const { purgeCacheHandler, purgeCacheByTypeHandler } = await import(
      '../../src/functions/cache.server'
    );
    cacheUseCases.purgeAllCache.execute.mockResolvedValue(4);
    cacheUseCases.purgeCacheByType.execute.mockResolvedValue(2);

    await expect(purgeCacheHandler(createStartEnv())).resolves.toEqual({
      message: 'All cache purged successfully',
      deletedCount: 4,
    });
    await expect(purgeCacheByTypeHandler(createStartEnv(), { type: 'users' })).resolves.toEqual({
      message: 'users cache purged successfully',
      deletedCount: 2,
    });
    await expect(
      purgeCacheByTypeHandler(createStartEnv(), { type: 'widgets' as 'users' }),
    ).rejects.toThrow(/Invalid cache type/i);
    expect(getCacheUseCases).toHaveBeenCalled();
  });
});

describe('KH-026 Start wiring and unchanged Hono surface', () => {
  it('adds authenticated createServerFn handlers and admin function middleware', () => {
    const functionFiles = collectFiles(join(repoRoot, 'src/functions')).filter((file) =>
      /\.(ts|tsx)$/.test(file),
    );
    const source = functionFiles.map((file) => readFileSync(file, 'utf8')).join('\n');

    expect(functionFiles.length).toBeGreaterThan(0);
    expect(source).toMatch(/createServerFn/);
    expect(source).toMatch(/createMiddleware\(\s*\{\s*type:\s*['"]function['"]/);
    expect(source).toMatch(/getStartAuth/);
    expect(source).toMatch(/getSession\(\s*\{\s*headers:/);
    expect(source).toMatch(/role\s*===\s*['"]admin['"]|role\s*!==\s*['"]admin['"]/);
    expect(source).toMatch(/banned\s*===\s*true/);
    expect(source).not.toMatch(/sendContext/);
    expect(readRepoFile('src/functions/admin.ts')).not.toMatch(/userTenants|tenant membership/i);
    expect(existsSync(join(repoRoot, 'src/start.ts'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/users'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/tenants'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/cache'))).toBe(false);
    expect(existsSync(join(repoRoot, 'src/routes/api/storage'))).toBe(true);
  });

  it('points only the root users and tenants callers at server functions', () => {
    const rootUsers = readRepoFile('src/shared/infrastructure/lib/queries/users.ts');
    const rootTenants = readRepoFile('src/shared/infrastructure/lib/queries/tenants.ts');
    const rootUsersPage = readRepoFile('src/features/users/presentation/pages/users.tsx');
    const webUsers = readRepoFile('apps/web/src/shared/infrastructure/lib/queries/users.ts');
    const webTenants = readRepoFile('apps/web/src/shared/infrastructure/lib/queries/tenants.ts');
    const webUsersPage = readRepoFile('apps/web/src/features/users/presentation/pages/users.tsx');
    const home = readRepoFile('src/features/public/presentation/pages/home.tsx');

    expect(rootUsers).toMatch(/from ['"]@\/functions\//);
    expect(rootUsers).not.toMatch(/usersApi/);
    expect(rootTenants).toMatch(/from ['"]@\/functions\//);
    expect(rootTenants).not.toMatch(/tenantsApi/);
    expect(rootUsersPage).not.toMatch(/api\.cache\.purge/);
    expect(rootUsersPage).toMatch(/purgeCache|from ['"]@\/functions\//);
    expect(webUsers).toMatch(/usersApi/);
    expect(webTenants).toMatch(/tenantsApi/);
    expect(webUsersPage).toMatch(/api\.cache\.purge/);
    expect(home).not.toMatch(/api\.hello/);
    expect(home).toMatch(/getHello|from ['"]@\/functions\/hello['"]/);
  });

  it('binds KV CACHE on the root Worker and keeps R2 STORAGE bound', () => {
    const wrangler = JSON.parse(stripJsonc(readRepoFile('wrangler.jsonc'))) as {
      kv_namespaces?: Array<{ binding?: string; id?: string }>;
      r2_buckets?: unknown;
      d1_databases?: unknown;
    };

    expect(wrangler.d1_databases).toBeDefined();
    expect(wrangler.kv_namespaces).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'CACHE' })]),
    );
    expect(wrangler.r2_buckets).toEqual(
      expect.arrayContaining([expect.objectContaining({ binding: 'STORAGE' })]),
    );
    expect(readRepoFile('wrangler.jsonc')).not.toMatch(/apps\/api\/\.wrangler\/state/);
  });

  it('keeps Hono routes mounted and unauthenticated, and keeps apps/web on the Hono client', () => {
    const apiIndex = readRepoFile('apps/api/src/index.ts');
    expect(apiIndex).toContain(".route('/users', usersRoutes)");
    expect(apiIndex).toContain(".route('/tenants', tenantsRoutes)");
    expect(apiIndex).toContain(".route('/cache', cacheRoutes)");
    expect(apiIndex).toContain(".route('/auth', authRoutes)");
    expect(apiIndex).toContain(".route('/storage', storageRoutes)");
    expect(apiIndex).not.toContain('requireAuth');
    expect(readRepoFile('apps/api/src/features/users/application/use-cases/users-use-cases.ts')).toContain(
      'c.env',
    );
    expect(readRepoFile('apps/web/src/shared/infrastructure/lib/api-client.ts')).toMatch(/hc<ApiType>/);
  });

  it('does not encrypt connection strings, fix purge prefixes, or import cloudflare:workers from src/server', () => {
    const kvCache = readRepoFile('src/server/cache/infrastructure/kv-cache.ts');
    const serverFiles = collectFiles(join(repoRoot, 'src/server')).filter((file) =>
      file.endsWith('.ts'),
    );

    expect(kvCache).toMatch(/purgeByType/);
    expect(readRepoFile('src/server/tenants/application/use-cases/create-connection.use-case.ts')).toContain(
      'connectionString',
    );
    for (const file of serverFiles) {
      expect(readFileSync(file, 'utf8'), file).not.toContain('cloudflare:workers');
      expect(readFileSync(file, 'utf8'), file).not.toMatch(/createServerFn/);
    }
  });
});
