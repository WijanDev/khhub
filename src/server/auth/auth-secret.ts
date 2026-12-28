const MIN_AUTH_SECRET_LENGTH = 32;

const PLACEHOLDER_AUTH_SECRETS = new Set([
  'change-this-in-production-use-random-32-chars',
  'better-auth-secret-12345678901234567890',
  'development-secret-change-in-production',
]);

export function requireStrongAuthSecret(secret: string | undefined): string {
  if (!secret) {
    throw new Error('AUTH_SECRET is required');
  }

  if (
    secret.length < MIN_AUTH_SECRET_LENGTH ||
    PLACEHOLDER_AUTH_SECRETS.has(secret) ||
    /change-this-in-production/i.test(secret)
  ) {
    throw new Error('AUTH_SECRET must be a strong secret of at least 32 characters');
  }

  return secret;
}
