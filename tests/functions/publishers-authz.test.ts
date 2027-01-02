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

describe('publishers server authorization', () => {
  beforeEach(() => {
    getSession.mockReset();
    getStartAuth.mockClear();
  });

  it('exports publishers server functions on the Start boundary', async () => {
    const publishers = await import('../../src/functions/publishers');
    expect(publishers.listPublishersFn).toBeDefined();
    expect(publishers.createPublisherFn).toBeDefined();
    expect(publishers.updatePublisherFn).toBeDefined();
    expect(publishers.markPublisherInactiveFn).toBeDefined();
    expect(publishers.linkPublisherLoginFn).toBeDefined();
    expect(publishers.unlinkPublisherLoginFn).toBeDefined();
    expect(publishers.listPublisherLoginsFn).toBeDefined();
  });

  it('rejects an anonymous caller from publishers server functions', async () => {
    const { requirePublisherActor } = await import('../../src/functions/publishers-auth');
    getSession.mockResolvedValue(null);

    await expect(
      requirePublisherActor(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listPublishers'),
      ),
    ).rejects.toThrow(/Unauthorized/);
  });

  it('rejects a banned caller from publishers server functions', async () => {
    const { requirePublisherActor } = await import('../../src/functions/publishers-auth');
    getSession.mockResolvedValue({
      user: { id: 'user-1', role: 'user', banned: true },
    });

    await expect(
      requirePublisherActor(
        createStartEnv(),
        new Request('http://localhost:3000/_serverFn/listPublishers'),
      ),
    ).rejects.toThrow(/Forbidden: banned/);
  });
});
