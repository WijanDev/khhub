import { createFileRoute } from '@tanstack/react-router';
import { storageSessionMiddleware } from '@/functions/storage-middleware';
import { getTenantFileInfoHandler } from '@/functions/storage.server';
import { decodeStorageKey } from '@/functions/storage-keys';
import { getWorkerEnv } from '@/functions/worker-env';
import type { StorageSession } from '@/functions/storage-auth';

export const Route = createFileRoute('/api/storage/tenants/$tenantId/files/info/$')({
  server: {
    middleware: [storageSessionMiddleware],
    handlers: {
      GET: async ({ request, params, context }) =>
        getTenantFileInfoHandler(
          getWorkerEnv(),
          request,
          { tenantId: params.tenantId, key: decodeStorageKey(params._splat) },
          (context as { session?: StorageSession }).session,
        ),
    },
  },
});
