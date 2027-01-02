import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Env } from '../../src/server/env';

const getSession = vi.fn();

vi.mock('../../src/server/auth/better-auth', () => ({
  getStartAuth: vi.fn(() => ({
    api: { getSession },
  })),
}));

import { getStartAuth } from '../../src/server/auth/better-auth';
import { readStartSession } from '../../src/functions/session.server';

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

describe('KH-86 server session helper', () => {
  beforeEach(() => {
    getSession.mockReset();
    vi.mocked(getStartAuth).mockClear();
  });

  it('returns the Better Auth session for the request headers', async () => {
    const session = { user: { id: 'user-1' }, session: { id: 'session-1' } };
    getSession.mockResolvedValue(session);
    const headers = new Headers({ cookie: 'better-auth.session_token=token' });
    const request = new Request('http://localhost:3000/auth/signin', { headers });

    await expect(readStartSession(createStartEnv(), request, headers)).resolves.toEqual(session);
    expect(getStartAuth).toHaveBeenCalledWith(expect.anything(), request.url);
    expect(getSession).toHaveBeenCalledWith({ headers });
  });

  it('returns null when Better Auth finds no session', async () => {
    getSession.mockResolvedValue(null);
    const headers = new Headers();
    const request = new Request('http://localhost:3000/auth/signin', { headers });

    await expect(readStartSession(createStartEnv(), request, headers)).resolves.toBeNull();
  });
});
