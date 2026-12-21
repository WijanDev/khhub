import { createFileRoute } from '@tanstack/react-router';
import { createCsrfMiddleware } from '@tanstack/react-start';
import {
  storageAdminMiddleware,
  storageSessionMiddleware,
} from '@/functions/storage-middleware';
import { listTenantFilesHandler, uploadTenantFileHandler } from '@/functions/storage.server';
import { getWorkerEnv } from '@/functions/worker-env';
import type { StorageSession } from '@/functions/storage-auth';

export const Route = createFileRoute('/api/storage/tenants/$tenantId/files/')({
  server: {
    middleware: [storageSessionMiddleware, storageAdminMiddleware],
    handlers: ({ createHandlers }) =>
      createHandlers({
        GET: async ({ request, params, context }) =>
          listTenantFilesHandler(
            getWorkerEnv(),
            request,
            params,
            (context as { session?: StorageSession }).session,
          ),
        POST: {
          middleware: [createCsrfMiddleware()],
          handler: async ({ request, params, context }) =>
            uploadTenantFileHandler(
              getWorkerEnv(),
              request,
              params,
              (context as { session?: StorageSession }).session,
            ),
        },
      }),
  },
});
