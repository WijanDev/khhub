/**
 * Email service initialization helper.
 * Creates the Cloudflare Email Sending service from the Worker EMAIL binding.
 */

import type { Env } from '../env';
import { createEmailService } from './infrastructure/factory';
import type { EmailService } from './domain/types';

/**
 * Create email service from environment configuration
 */
export function createEmailServiceFromEnv(env: Env): EmailService {
  if (!env.EMAIL) {
    throw new Error('EMAIL send_email binding is required');
  }

  return createEmailService(env.EMAIL);
}
