import { createFileRoute } from '@tanstack/react-router';
import { createCsrfMiddleware } from '@tanstack/react-start';
import {
  storageAdminMiddleware,
  storageSessionMiddleware,
} from '@/functions/storage-middleware';
import {
  deleteTenantFileHandler,
  downloadTenantFileHandler,
  getTenantFileInfoHandler,
  listTenantFilesHandler,
  uploadTenantFileHandler,
} from '@/functions/storage.server';
import { decodeStorageKey } from '@/functions/storage-keys';
import { getWorkerEnv } from '@/functions/worker-env';
import type { StorageSession } from '@/functions/storage-auth';

function splatKey(splat: string | undefined): string {
  return decodeStorageKey(splat);
}

function infoKey(splat: string): string | null {
  if (splat === 'info' || splat.startsWith('info/')) {
    return splat.slice('info/'.length);
  }
  return null;
}

export const Route = createFileRoute('/api/storage/tenants/$tenantId/files/$')({
  server: {
    middleware: [storageSessionMiddleware, storageAdminMiddleware],
    handlers: ({ createHandlers }) =>
      createHandlers({
        GET: async ({ request, params, context }) => {
          const session = (context as { session?: StorageSession }).session;
          const splat = splatKey(params._splat);
          if (!splat) {
            return listTenantFilesHandler(getWorkerEnv(), request, params, session);
          }
          const nestedInfoKey = infoKey(splat);
          if (nestedInfoKey !== null) {
            return getTenantFileInfoHandler(
              getWorkerEnv(),
              request,
              { tenantId: params.tenantId, key: nestedInfoKey },
              session,
            );
          }
          return downloadTenantFileHandler(
            getWorkerEnv(),
            request,
            { tenantId: params.tenantId, key: splat },
            session,
          );
        },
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
        DELETE: {
          middleware: [createCsrfMiddleware()],
          handler: async ({ request, params, context }) =>
            deleteTenantFileHandler(
              getWorkerEnv(),
              request,
              { tenantId: params.tenantId, key: splatKey(params._splat) },
              (context as { session?: StorageSession }).session,
            ),
        },
      }),
  },
});
