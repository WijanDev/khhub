import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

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

vi.mock('cloudflare:workers', () => ({
  env: {
    ENVIRONMENT: 'development',
  },
}));

const getSession = vi.fn();
const getStartAuth = vi.fn(() => ({
  api: { getSession },
}));

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth,
}));

describe('congregation server authorization', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('rejects an anonymous caller from the global admin module', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue(null);

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/createCongregation'),
      ),
    ).rejects.toThrow(/Unauthorized/);
  });

  it('rejects a signed-in non-admin from the global admin module', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'user-1', role: 'user', banned: false },
    });

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/archiveCongregation'),
      ),
    ).rejects.toThrow(/Forbidden: admin required/);
  });

  it('rejects a banned admin from the global admin module', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', banned: true },
    });

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers'),
      ),
    ).rejects.toThrow(/Forbidden: banned/);
  });

  it('exports admin congregation and account server functions', async () => {
    const congregations = await import('../../src/functions/congregations');
    const users = await import('../../src/functions/users');
    expect(congregations.createCongregationFn).toBeDefined();
    expect(congregations.updateCongregationFn).toBeDefined();
    expect(congregations.archiveCongregationFn).toBeDefined();
    expect(congregations.activateCongregationFn).toBeDefined();
    expect(congregations.assignCoordinatorFn).toBeDefined();
    expect(congregations.replaceCoordinatorFn).toBeDefined();
    expect(congregations.markCongregationElderFn).toBeDefined();
    expect(congregations.getCongregationAccessFn).toBeDefined();
    expect(congregations.listCongregationMembersFn).toBeDefined();
    expect(users.updateUser).toBeDefined();
    expect(users.deleteUser).toBeDefined();
    expect(users.listUsers).toBeDefined();
  });

  it('loads congregation server function wrappers', async () => {
    const congregations = await import('../../src/functions/congregations');
    expect(congregations.listCongregationsFn).toBeDefined();
    expect(congregations.createCongregationFn).toBeDefined();
  });
});
