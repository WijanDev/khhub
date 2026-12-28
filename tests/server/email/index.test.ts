import { describe, it, expect, vi } from 'vite-plus/test';
import {
  createEmailService,
  CloudflareEmailService,
} from '../../../src/server/email/infrastructure/factory';

describe('createEmailService', () => {
  it('creates CloudflareEmailService from the EMAIL binding', () => {
    const binding = { send: vi.fn() };
    const service = createEmailService(binding as never);

    expect(service).toBeInstanceOf(CloudflareEmailService);
    expect((service as unknown as { defaultFrom: string }).defaultFrom).toBe(
      'KH Hub <noreply@khhub.app>'
    );
  });

  it('creates CloudflareEmailService with a custom defaultFrom', () => {
    const binding = { send: vi.fn() };
    const service = createEmailService(binding as never, 'Custom <custom@example.com>');

    expect((service as unknown as { defaultFrom: string }).defaultFrom).toBe(
      'Custom <custom@example.com>'
    );
  });

  it('throws when the EMAIL binding is missing', () => {
    expect(() => {
      createEmailService(undefined as never);
    }).toThrow('EMAIL send_email binding is required');
  });

  it('returns a service that implements EmailService', () => {
    const service = createEmailService({ send: vi.fn() } as never);

    expect(typeof service.sendEmail).toBe('function');
    expect(typeof service.sendSimpleEmail).toBe('function');
  });
});

describe('exports', () => {
  it('exports CloudflareEmailService', () => {
    expect(CloudflareEmailService).toBeDefined();
  });
});
