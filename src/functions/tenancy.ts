import { createServerFn } from '@tanstack/react-start';
import { invitationMiddleware } from './middleware';
import { getCurrentTenantHandler } from './tenancy.server';
import { getWorkerEnv } from './worker-env';

export const getCurrentTenantFn = createServerFn({ method: 'GET' })
  .middleware([invitationMiddleware])
  .handler(async ({ context }) => getCurrentTenantHandler(getWorkerEnv(), context.actor));
