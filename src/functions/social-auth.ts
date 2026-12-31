import { createServerFn } from '@tanstack/react-start';
import { isGoogleSocialConfigured } from '@/server/auth/better-auth';
import { getWorkerEnv } from './worker-env';

export const getSocialAuthConfigFn = createServerFn({ method: 'GET' }).handler(async () => {
  const env = getWorkerEnv();
  return {
    google: isGoogleSocialConfigured({
      googleClientId: env.GOOGLE_CLIENT_ID,
      googleClientSecret: env.GOOGLE_CLIENT_SECRET,
    }),
  };
});
