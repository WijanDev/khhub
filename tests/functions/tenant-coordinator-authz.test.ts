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

const getSession = vi.fn();
const getStartAuth = vi.fn(() => ({
  api: { getSession },
}));

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth,
}));

describe('coordinator is not a global application administrator', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('rejects a signed-in coordinator from a global admin operation', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'coord-1', role: 'user', banned: false },
    });

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers')
      )
    ).rejects.toThrow(/Forbidden: admin required/);
  });

  it('rejects a session whose global role is coordinador', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    getSession.mockResolvedValue({
      user: { id: 'coord-1', role: 'coordinador', banned: false },
    });

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers')
      )
    ).rejects.toThrow(/Forbidden: admin required/);
  });

  it('still allows the global admin role', async () => {
    const { requireAdminSession } = await import('../../src/functions/admin');
    const session = { user: { id: 'admin-1', role: 'admin', banned: false } };
    getSession.mockResolvedValue(session);

    await expect(
      requireAdminSession(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listUsers')
      )
    ).resolves.toEqual(session);
  });
});
