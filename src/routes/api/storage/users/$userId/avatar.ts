import { createFileRoute } from '@tanstack/react-router';
import { createCsrfMiddleware } from '@tanstack/react-start';
import { storageSessionMiddleware } from '@/functions/storage-middleware';
import {
  deleteAvatarHandler,
  downloadAvatarHandler,
  uploadAvatarHandler,
} from '@/functions/storage.server';
import { getWorkerEnv } from '@/functions/worker-env';
import type { StorageSession } from '@/functions/storage-auth';

export const Route = createFileRoute('/api/storage/users/$userId/avatar')({
  server: {
    middleware: [storageSessionMiddleware],
    handlers: ({ createHandlers }) =>
      createHandlers({
        GET: async ({ request, params, context }) =>
          downloadAvatarHandler(
            getWorkerEnv(),
            request,
            params,
            (context as { session?: StorageSession }).session,
          ),
        POST: {
          middleware: [createCsrfMiddleware()],
          handler: async ({ request, params, context }) =>
            uploadAvatarHandler(
              getWorkerEnv(),
              request,
              params,
              (context as { session?: StorageSession }).session,
            ),
        },
        DELETE: {
          middleware: [createCsrfMiddleware()],
          handler: async ({ request, params, context }) =>
            deleteAvatarHandler(
              getWorkerEnv(),
              request,
              params,
              (context as { session?: StorageSession }).session,
            ),
        },
      }),
  },
});
