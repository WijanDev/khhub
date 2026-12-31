import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const workerEnv = vi.hoisted(() => ({
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
}));

vi.mock('cloudflare:workers', () => ({
  env: workerEnv,
}));

import { socialAuthConfigFromEnv } from '../../src/functions/social-auth-config';

describe('social auth config', () => {
  beforeEach(() => {
    workerEnv.GOOGLE_CLIENT_ID = '';
    workerEnv.GOOGLE_CLIENT_SECRET = '';
  });

  it('reports Google as off when either secret is missing', () => {
    expect(socialAuthConfigFromEnv({})).toEqual({ google: false });
    expect(
      socialAuthConfigFromEnv({
        GOOGLE_CLIENT_ID: 'google-client-id',
      }),
    ).toEqual({ google: false });
  });

  it('reports Google as on when both secrets are set', () => {
    expect(
      socialAuthConfigFromEnv({
        GOOGLE_CLIENT_ID: 'google-client-id',
        GOOGLE_CLIENT_SECRET: 'google-client-secret',
      }),
    ).toEqual({ google: true });
  });

  it('reads Google availability from Worker secrets', async () => {
    const { getWorkerEnv } = await import('../../src/functions/worker-env');
    expect(socialAuthConfigFromEnv(getWorkerEnv())).toEqual({ google: false });
    workerEnv.GOOGLE_CLIENT_ID = 'google-client-id';
    workerEnv.GOOGLE_CLIENT_SECRET = 'google-client-secret';
    expect(socialAuthConfigFromEnv(getWorkerEnv())).toEqual({ google: true });
  });
});
