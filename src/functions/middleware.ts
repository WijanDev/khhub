import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { requireAdminSession } from './admin';
import { getWorkerEnv } from './worker-env';

export const adminMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const session = await requireAdminSession(getWorkerEnv(), getRequest());
  return next({ context: { session } });
});
