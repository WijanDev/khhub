/**
 * Cloudflare Email Sending adapter.
 * Uses the Worker `send_email` binding (`env.EMAIL.send()`).
 * Docs: https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
 */

import type { SendEmailOptions, SendEmailResult } from '../../domain/types';
import { AbstractEmailService } from './base';

export type CloudflareEmailAddress = string | { email: string; name: string };

export interface CloudflareSendEmailBinding {
  send(message: {
    to?: CloudflareEmailAddress | CloudflareEmailAddress[];
    cc?: CloudflareEmailAddress | CloudflareEmailAddress[];
    bcc?: CloudflareEmailAddress | CloudflareEmailAddress[];
    from: CloudflareEmailAddress;
    subject: string;
    html?: string;
    text?: string;
    replyTo?: CloudflareEmailAddress;
    headers?: Record<string, string>;
  }): Promise<{ messageId: string }>;
}

const NAMED_ADDRESS = /^([^<]*)<([^>]+)>$/;

export function toCloudflareAddress(value: string): CloudflareEmailAddress {
  const match = NAMED_ADDRESS.exec(value.trim());
  if (!match) {
    return value.trim();
  }

  const name = match[1].trim().replace(/^"|"$/g, '');
  const email = match[2].trim();
  if (!name) {
    return email;
  }

  return { email, name };
}

export class CloudflareEmailService extends AbstractEmailService {
  readonly defaultFrom: string;
  private readonly binding: CloudflareSendEmailBinding;

  constructor(
    binding: CloudflareSendEmailBinding,
    defaultFrom: string = 'KH Hub <noreply@khhub.app>'
  ) {
    super();
    this.binding = binding;
    this.defaultFrom = defaultFrom;
  }

  async sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
    const {
      to,
      subject,
      html,
      text,
      from = this.defaultFrom,
      replyTo,
      cc,
      bcc,
      tags,
      headers,
    } = options;

    const payload: Parameters<CloudflareSendEmailBinding['send']>[0] = {
      from: toCloudflareAddress(from),
      to: this.toCloudflareRecipients(to),
      subject,
      html,
    };

    if (text) {
      payload.text = text;
    }

    if (cc) {
      payload.cc = this.toCloudflareRecipients(cc);
    }

    if (bcc) {
      payload.bcc = this.toCloudflareRecipients(bcc);
    }

    if (replyTo) {
      payload.replyTo = toCloudflareAddress(replyTo);
    }

    if (headers) {
      payload.headers = headers;
    } else if (tags) {
      payload.headers = Array.isArray(tags)
        ? tags.reduce<Record<string, string>>(
            (acc, tag) => ({ ...acc, [`X-Tag-${tag}`]: 'true' }),
            {}
          )
        : Object.entries(tags).reduce<Record<string, string>>(
            (acc, [key, value]) => ({ ...acc, [`X-Tag-${key}`]: value }),
            {}
          );
    }

    try {
      const result = await this.binding.send(payload);
      return {
        id: result.messageId,
        status: 'sent',
        error: undefined,
      };
    } catch (error: unknown) {
      console.error('Failed to send email with Cloudflare Email Sending:', error);
      return {
        status: 'failed',
        error: this.getErrorMessage(error),
      };
    }
  }

  private toCloudflareRecipients(
    value: string | string[]
  ): CloudflareEmailAddress | CloudflareEmailAddress[] {
    if (Array.isArray(value)) {
      return value.map(toCloudflareAddress);
    }
    return toCloudflareAddress(value);
  }
}
