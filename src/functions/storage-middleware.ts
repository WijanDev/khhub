import { createMiddleware } from '@tanstack/react-start';
import { getWorkerEnv } from './worker-env';
import {
  authErrorResponse,
  requireAdminSessionUser,
  requireStorageSession,
  type StorageSession,
} from './storage-auth';

export const storageSessionMiddleware = createMiddleware({ type: 'request' }).server(
  async ({ next, request }) => {
    try {
      const session = await requireStorageSession(getWorkerEnv(), request);
      return next({ context: { session } });
    } catch (error) {
      return authErrorResponse(error);
    }
  },
);

export const storageAdminMiddleware = createMiddleware({ type: 'request' }).server(
  async ({ next, context }) => {
    try {
      requireAdminSessionUser((context as unknown as { session: StorageSession }).session);
    } catch (error) {
      return authErrorResponse(error);
    }
    return next();
  },
);
