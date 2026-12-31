import { isAppleSocialConfigured, isGoogleSocialConfigured } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';

export function socialAuthConfigFromEnv(
  env: Pick<Env, 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET' | 'APPLE_CLIENT_ID' | 'APPLE_CLIENT_SECRET'>,
): { google: boolean; apple: boolean } {
  return {
    google: isGoogleSocialConfigured({
      googleClientId: env.GOOGLE_CLIENT_ID,
      googleClientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
    apple: isAppleSocialConfigured({
      appleClientId: env.APPLE_CLIENT_ID,
      appleClientSecret: env.APPLE_CLIENT_SECRET,
    }),
  };
}
