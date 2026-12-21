import { createMiddleware } from '@tanstack/react-start';
import { getWorkerEnv } from './worker-env';
import {
  authErrorResponse,
  requireAdminSessionUser,
  requireStorageSession,
  type StorageSession,
} from './storage-auth';

function isMutatingMethod(method: string): boolean {
  return method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
}

export function assertSameOriginMutation(request: Request): void {
  if (!isMutatingMethod(request.method)) {
    return;
  }

  const requestOrigin = new URL(request.url).origin;
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite === 'same-origin') {
    return;
  }

  const origin = request.headers.get('Origin');
  if (origin && origin === requestOrigin) {
    return;
  }

  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      if (new URL(referer).origin === requestOrigin) {
        return;
      }
    } catch {
      // Fall through to the CSRF rejection.
    }
  }

  throw new Error('Forbidden: CSRF');
}

export const storageCsrfMiddleware = createMiddleware({ type: 'request' }).server(
  async ({ next, request }) => {
    try {
      assertSameOriginMutation(request);
    } catch (error) {
      return authErrorResponse(error);
    }
    return next();
  },
);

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
