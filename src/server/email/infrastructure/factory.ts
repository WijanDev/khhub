/**
 * Email service factory.
 * Cloudflare Email Sending is the only transactional sender.
 */

import type { EmailService } from '../domain/types';
import { CloudflareEmailService, type CloudflareSendEmailBinding } from './adapters/cloudflare';

export type { EmailService, SendEmailOptions, SendEmailResult } from '../domain/types';
export { CloudflareEmailService } from './adapters/cloudflare';

/**
 * Create the Cloudflare Email Sending service from the Worker EMAIL binding.
 */
export function createEmailService(
  binding: CloudflareSendEmailBinding | undefined,
  defaultFrom: string = 'KH Hub <noreply@khhub.app>'
): EmailService {
  if (!binding) {
    throw new Error('EMAIL send_email binding is required');
  }

  return new CloudflareEmailService(binding, defaultFrom);
}
