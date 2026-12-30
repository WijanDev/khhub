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

describe('invitation server authorization', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('rejects anonymous invitation creation', async () => {
    const { requireInvitationActor } = await import('../../src/functions/invitations-auth');
    getSession.mockResolvedValue(null);

    await expect(
      requireInvitationActor(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/createInvitation'),
      ),
    ).rejects.toThrow(/Unauthorized/);
  });

  it('rejects a banned signed-in user', async () => {
    const { requireInvitationActor } = await import('../../src/functions/invitations-auth');
    getSession.mockResolvedValue({
      user: { id: 'admin-1', role: 'admin', banned: true },
    });

    await expect(
      requireInvitationActor(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/createInvitation'),
      ),
    ).rejects.toThrow(/Forbidden: banned/);
  });

  it('returns the signed-in actor for a non-banned session', async () => {
    const { requireInvitationActor } = await import('../../src/functions/invitations-auth');
    getSession.mockResolvedValue({
      user: { id: 'coord-1', role: 'user', banned: false },
    });

    await expect(
      requireInvitationActor(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/createInvitation'),
      ),
    ).resolves.toMatchObject({ id: 'coord-1', role: 'user', banned: false });
  });
});
