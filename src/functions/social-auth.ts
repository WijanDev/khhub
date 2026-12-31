import { createServerFn } from '@tanstack/react-start';
import { isGoogleSocialConfigured } from '@/server/auth/better-auth';
import type { Env } from '@/server/env';
import { getWorkerEnv } from './worker-env';

export function socialAuthConfigFromEnv(
  env: Pick<Env, 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET'>,
): { google: boolean } {
  return {
    google: isGoogleSocialConfigured({
      googleClientId: env.GOOGLE_CLIENT_ID,
      googleClientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
  };
}

export function loadSocialAuthConfig(): { google: boolean } {
  return socialAuthConfigFromEnv(getWorkerEnv());
}

export const getSocialAuthConfigFn = createServerFn({ method: 'GET' }).handler(() =>
  Promise.resolve(loadSocialAuthConfig()),
);
