import { createServerFn } from '@tanstack/react-start';
import { getWorkerEnv } from './worker-env';
import { socialAuthConfigFromEnv } from './social-auth-config';

export const getSocialAuthConfigFn = createServerFn({ method: 'GET' }).handler(() =>
  Promise.resolve(socialAuthConfigFromEnv(getWorkerEnv())),
);
