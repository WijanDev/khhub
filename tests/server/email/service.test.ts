import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { createEmailServiceFromEnv } from '../../../src/server/email/service';
import type { Env } from '../../../src/server/env';

const mockEmailService = {
  sendEmail: vi.fn(),
  sendSimpleEmail: vi.fn(),
};

vi.mock('../../../src/server/email/infrastructure/factory', () => ({
  createEmailService: vi.fn(() => mockEmailService),
}));

function createEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: {} as D1Database,
    CACHE: {} as KVNamespace,
    STORAGE: {} as R2Bucket,
    EMAIL: { send: vi.fn() } as unknown as Env['EMAIL'],
    ...overrides,
  };
}

describe('createEmailServiceFromEnv', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates the Cloudflare email service from the EMAIL binding', async () => {
    const { createEmailService } = await import('../../../src/server/email/infrastructure/factory');
    const env = createEnv();

    const service = createEmailServiceFromEnv(env);

    expect(service).toBe(mockEmailService);
    expect(createEmailService).toHaveBeenCalledWith(env.EMAIL);
  });

  it('throws when the EMAIL binding is missing', () => {
    const env = createEnv({ EMAIL: undefined });

    expect(() => {
      createEmailServiceFromEnv(env);
    }).toThrow('EMAIL send_email binding is required');
  });
});
