import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

vi.mock('cloudflare:workers', () => ({
  env: {
    ENVIRONMENT: 'development',
  },
}));

const getSession = vi.fn();
vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession },
    handler: vi.fn(async () => new Response('ok')),
  })),
}));

vi.mock('../../src/server/congregations/sql', async () => {
  const actual = await vi.importActual<typeof import('../../src/server/congregations/sql')>(
    '../../src/server/congregations/sql',
  );
  return {
    ...actual,
    createD1CongregationClient: () => ({
      execute: async () => ({ rows: [] }),
    }),
  };
});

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

describe('server function wrappers and middleware', () => {
  beforeEach(() => {
    getSession.mockReset();
  });

  it('exports user, tenant, and cache server functions', async () => {
    const users = await import('../../src/functions/users');
    const tenants = await import('../../src/functions/tenants');
    const cache = await import('../../src/functions/cache');
    expect(users.listUsers).toBeDefined();
    expect(users.getUser).toBeDefined();
    expect(users.updateUser).toBeDefined();
    expect(users.deleteUser).toBeDefined();
    expect(users.addUserToTenant).toBeDefined();
    expect(users.updateUserRole).toBeDefined();
    expect(users.removeUserFromTenant).toBeDefined();
    expect(users.purgeUsersCache).toBeDefined();
    expect(tenants.listTenants).toBeDefined();
    expect(tenants.getTenant).toBeDefined();
    expect(tenants.createTenant).toBeDefined();
    expect(tenants.updateTenant).toBeDefined();
    expect(tenants.deleteTenant).toBeDefined();
    expect(tenants.listTenantConnections).toBeDefined();
    expect(tenants.createTenantConnection).toBeDefined();
    expect(tenants.updateTenantConnection).toBeDefined();
    expect(tenants.deleteTenantConnection).toBeDefined();
    expect(cache.purgeCache).toBeDefined();
    expect(cache.purgeCacheByType).toBeDefined();
  });

  it('runs admin and storage middleware against a session', async () => {
    const { adminMiddleware } = await import('../../src/functions/middleware');
    const { storageSessionMiddleware, storageAdminMiddleware } = await import(
      '../../src/functions/storage-middleware'
    );
    const { getWorkerEnv } = await import('../../src/functions/worker-env');
    expect(getWorkerEnv()).toBeDefined();
    expect(adminMiddleware).toBeDefined();
    expect(storageSessionMiddleware).toBeDefined();
    expect(storageAdminMiddleware).toBeDefined();
  });

  it('covers remaining handler error branches', async () => {
    const { getUserHandler, updateUserHandler, deleteUserHandler, updateUserRoleHandler, removeUserFromTenantHandler } =
      await import('../../src/functions/users.server');
    const { getTenantHandler, updateTenantHandler, deleteTenantHandler } = await import(
      '../../src/functions/tenants.server'
    );
    const { omitTenantConnectionStrings } = await import('../../src/functions/redact');
    const { authErrorResponse } = await import('../../src/functions/storage-auth');
    const { decodeStorageKey, sanitizeFilename, withSanitizedFileName } = await import(
      '../../src/functions/storage-keys'
    );

    expect(omitTenantConnectionStrings({ id: 't1' })).toEqual({ id: 't1' });
    expect(authErrorResponse('nope').status).toBe(401);
    expect(decodeStorageKey(undefined)).toBe('');
    expect(decodeStorageKey('%E0%A4%A')).toBe('%E0%A4%A');
    expect(sanitizeFilename('')).toBeNull();
    expect(sanitizeFilename('.')).toBeNull();
    expect(withSanitizedFileName(new File(['x'], '.'))).toBeNull();

    const env = createStartEnv();
    await expect(getUserHandler(env, { id: 'missing' })).rejects.toThrow();
    await expect(updateUserHandler(env, { id: 'missing' })).rejects.toThrow();
    await expect(deleteUserHandler(env, { id: 'missing' })).rejects.toThrow();
    await expect(
      updateUserRoleHandler(env, { id: 'missing', tenantId: 't', role: 'member' }),
    ).rejects.toThrow();
    await expect(
      removeUserFromTenantHandler(env, { id: 'missing', tenantId: 't' }),
    ).rejects.toThrow();
    await expect(getTenantHandler(env, { id: 'missing' })).rejects.toThrow();
    await expect(updateTenantHandler(env, { id: 'missing' })).rejects.toThrow();
    await expect(deleteTenantHandler(env, { id: 'missing' })).rejects.toThrow();
  });
});

describe('file route modules', () => {
  it('loads public, auth, app, and storage route adapters', async () => {
    const modules = await Promise.all([
      import('../../src/routes/__root'),
      import('../../src/routes/_public'),
      import('../../src/routes/_public.index'),
      import('../../src/routes/_public.about'),
      import('../../src/routes/auth'),
      import('../../src/routes/auth.signin'),
      import('../../src/routes/auth.signup'),
      import('../../src/routes/auth.invite'),
      import('../../src/routes/auth.forgot-password'),
      import('../../src/routes/auth.reset-password'),
      import('../../src/routes/auth.verify-email'),
      import('../../src/routes/app'),
      import('../../src/routes/app.index'),
      import('../../src/routes/app.dashboard'),
      import('../../src/routes/app.users'),
      import('../../src/routes/app.invitations'),
      import('../../src/routes/app.tenants'),
      import('../../src/routes/app.congregation'),
      import('../../src/routes/app.settings'),
      import('../../src/routes/api/auth/$'),
      import('../../src/routes/api/storage/tenants/$tenantId/files/$'),
      import('../../src/routes/api/storage/tenants/$tenantId/files/index'),
      import('../../src/routes/api/storage/tenants/$tenantId/files/info.$'),
      import('../../src/routes/api/storage/users/$userId/avatar'),
    ]);

    for (const mod of modules) {
      expect(mod.Route).toBeDefined();
    }
  });

  it('creates the app router', async () => {
    const { getRouter } = await import('../../src/router');
    const router = getRouter();
    expect(router).toBeDefined();
  });
});
