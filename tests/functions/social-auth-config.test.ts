import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const workerEnv = vi.hoisted(() => ({
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  APPLE_CLIENT_ID: '',
  APPLE_CLIENT_SECRET: '',
}));

vi.mock('cloudflare:workers', () => ({
  env: workerEnv,
}));

import { socialAuthConfigFromEnv } from '../../src/functions/social-auth-config';

describe('social auth config', () => {
  beforeEach(() => {
    workerEnv.GOOGLE_CLIENT_ID = '';
    workerEnv.GOOGLE_CLIENT_SECRET = '';
    workerEnv.APPLE_CLIENT_ID = '';
    workerEnv.APPLE_CLIENT_SECRET = '';
  });

  it('reports Google as off when either secret is missing', () => {
    expect(socialAuthConfigFromEnv({})).toEqual({ google: false, apple: false });
    expect(
      socialAuthConfigFromEnv({
        GOOGLE_CLIENT_ID: 'google-client-id',
      }),
    ).toEqual({ google: false, apple: false });
  });

  it('reports Google as on when both secrets are set', () => {
    expect(
      socialAuthConfigFromEnv({
        GOOGLE_CLIENT_ID: 'google-client-id',
        GOOGLE_CLIENT_SECRET: 'google-client-secret',
      }),
    ).toEqual({ google: true, apple: false });
  });

  it('reports Apple as off when either secret is missing', () => {
    expect(
      socialAuthConfigFromEnv({
        APPLE_CLIENT_ID: 'apple-client-id',
      }),
    ).toEqual({ google: false, apple: false });
  });

  it('reports Apple as on when both secrets are set', () => {
    expect(
      socialAuthConfigFromEnv({
        APPLE_CLIENT_ID: 'apple-client-id',
        APPLE_CLIENT_SECRET: 'apple-client-secret',
      }),
    ).toEqual({ google: false, apple: true });
  });

  it('reads Google and Apple availability from Worker secrets', async () => {
    const { getWorkerEnv } = await import('../../src/functions/worker-env');
    expect(socialAuthConfigFromEnv(getWorkerEnv())).toEqual({ google: false, apple: false });
    workerEnv.GOOGLE_CLIENT_ID = 'google-client-id';
    workerEnv.GOOGLE_CLIENT_SECRET = 'google-client-secret';
    expect(socialAuthConfigFromEnv(getWorkerEnv())).toEqual({ google: true, apple: false });
    workerEnv.APPLE_CLIENT_ID = 'apple-client-id';
    workerEnv.APPLE_CLIENT_SECRET = 'apple-client-secret';
    expect(socialAuthConfigFromEnv(getWorkerEnv())).toEqual({ google: true, apple: true });
  });
});
