import { describe, it, expect, vi, beforeEach } from 'vite-plus/test';
import { CloudflareEmailService } from '../../../src/server/email/infrastructure/adapters/cloudflare';

function createBinding(send = vi.fn()) {
  return { send };
}

describe('CloudflareEmailService', () => {
  let send: ReturnType<typeof vi.fn>;
  let service: CloudflareEmailService;

  beforeEach(() => {
    send = vi.fn();
    service = new CloudflareEmailService(createBinding(send), 'KH Hub <noreply@khhub.app>');
  });

  it('sends through the EMAIL binding with the documented send() payload', async () => {
    send.mockResolvedValue({ messageId: 'msg-123' });

    const result = await service.sendEmail({
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
    });

    expect(result).toEqual({
      id: 'msg-123',
      status: 'sent',
      error: undefined,
    });
    expect(send).toHaveBeenCalledWith({
      from: { email: 'noreply@khhub.app', name: 'KH Hub' },
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
    });
  });

  it('keeps a plain from address as a string', async () => {
    send.mockResolvedValue({ messageId: 'msg-123' });
    service = new CloudflareEmailService(createBinding(send), 'noreply@example.com');

    await service.sendEmail({
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
    });

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'noreply@example.com',
      })
    );
  });

  it('forwards text, cc, bcc, replyTo, and headers', async () => {
    send.mockResolvedValue({ messageId: 'msg-123' });

    await service.sendEmail({
      to: ['a@example.com', 'b@example.com'],
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
      text: 'Test text',
      cc: 'cc@example.com',
      bcc: ['bcc@example.com'],
      replyTo: 'KH Hub <replies@khhub.app>',
      headers: { 'X-Custom': 'value' },
    });

    expect(send).toHaveBeenCalledWith({
      from: { email: 'noreply@khhub.app', name: 'KH Hub' },
      to: ['a@example.com', 'b@example.com'],
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
      text: 'Test text',
      cc: 'cc@example.com',
      bcc: ['bcc@example.com'],
      replyTo: { email: 'replies@khhub.app', name: 'KH Hub' },
      headers: { 'X-Custom': 'value' },
    });
  });

  it('maps tags to X-Tag headers when headers are omitted', async () => {
    send.mockResolvedValue({ messageId: 'msg-123' });

    await service.sendEmail({
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
      tags: { kind: 'reset' },
    });

    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: { 'X-Tag-kind': 'reset' },
      })
    );
  });

  it('returns a failed result when the binding throws', async () => {
    const error = Object.assign(new Error('Domain not available for sending'), {
      code: 'E_SENDER_DOMAIN_NOT_AVAILABLE',
    });
    send.mockRejectedValue(error);

    const result = await service.sendEmail({
      to: 'recipient@example.com',
      subject: 'Test Subject',
      html: '<p>Test HTML</p>',
    });

    expect(result).toEqual({
      status: 'failed',
      error: 'Domain not available for sending',
    });
  });

  it('sends a simple email through sendEmail', async () => {
    send.mockResolvedValue({ messageId: 'msg-456' });

    const result = await service.sendSimpleEmail(
      'recipient@example.com',
      'Simple',
      '<p>Hi</p>',
      'Hi'
    );

    expect(result.id).toBe('msg-456');
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'recipient@example.com',
        subject: 'Simple',
        html: '<p>Hi</p>',
        text: 'Hi',
      })
    );
  });
});
