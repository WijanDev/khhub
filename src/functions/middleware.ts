import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireAdminSession } from './admin';
import { requireInvitationActor } from './invitations-auth';
import { getWorkerEnv } from './worker-env';

export const adminMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const session = await requireAdminSession(getWorkerEnv(), getRequest());
  return next({ context: { session } });
});

export const invitationMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const actor = await requireInvitationActor(getWorkerEnv(), getRequest());
  return next({ context: { actor } });
});
