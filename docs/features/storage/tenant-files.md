# Tenant files

**Status:** Hono API implemented and unauthenticated; root Start server routes require an admin session; no web UI  
**Group:** storage

## Purpose

Upload, list, download, inspect, and delete files in R2 under a tenant prefix.

## Code

| Layer | Path |
| --- | --- |
| Hono router | [`apps/api/src/features/storage/presentation/router.ts`](../../../apps/api/src/features/storage/presentation/router.ts) |
| Start routes | [`src/routes/api/storage/tenants/$tenantId/files`](../../../src/routes/api/storage/tenants/$tenantId/files) |
| Use cases | [`upload-tenant-file.use-case.ts`](../../../src/server/storage/application/use-cases/upload-tenant-file.use-case.ts), [`list-tenant-files.use-case.ts`](../../../src/server/storage/application/use-cases/list-tenant-files.use-case.ts), [`get-file-info.use-case.ts`](../../../src/server/storage/application/use-cases/get-file-info.use-case.ts), [`download-file.use-case.ts`](../../../src/server/storage/application/use-cases/download-file.use-case.ts), [`delete-file.use-case.ts`](../../../src/server/storage/application/use-cases/delete-file.use-case.ts) |
| Factory | [`storage-use-cases.ts`](../../../src/server/storage/storage-use-cases.ts) |
| R2 adapter | [`src/server/storage/infrastructure/r2-storage.ts`](../../../src/server/storage/infrastructure/r2-storage.ts) |
| Web client (unused) | [`api-client.ts`](../../../apps/web/src/shared/infrastructure/lib/api-client.ts) (`storageApi`) |
| Tests | [`apps/api/tests/features/storage/presentation/router.test.ts`](../../../apps/api/tests/features/storage/presentation/router.test.ts), [`r2-storage.test.ts`](../../../apps/api/tests/features/storage/infrastructure/r2-storage.test.ts), [`tests/storage/storage-server-routes.test.ts`](../../../tests/storage/storage-server-routes.test.ts) |

## Behavior

| Action | Route |
| --- | --- |
| Upload | `POST /storage/tenants/:tenantId/files` multipart `file` |
| List | `GET /storage/tenants/:tenantId/files?cursor&limit` |
| Info | `GET /storage/files/info/*` |
| Download | `GET /storage/files/*` |
| Delete | `DELETE /storage/files/*` |

Root Start routes:

| Action | Route |
| --- | --- |
| Upload | `POST /api/storage/tenants/:tenantId/files` multipart `file` |
| List | `GET /api/storage/tenants/:tenantId/files?cursor&limit` |
| Info | `GET /api/storage/tenants/:tenantId/files/info/*` |
| Download | `GET /api/storage/tenants/:tenantId/files/*` |
| Delete | `DELETE /api/storage/tenants/:tenantId/files/*` |

Upload key: `tenants/{tenantId}/files/{timestamp}-{originalName}`. Max size 100 MB. List is prefix-scoped. Hono download/delete use the raw key. Start download, info, and delete require a key under `tenants/{tenantId}/files/` for the tenant in the path. Start uploads sanitize the filename. Start downloads use `Cache-Control: private`. Mutating Start tenant-file routes use `createCsrfMiddleware()` and reject a cross-origin upload or delete.

## Gaps

- Hono storage has no auth or tenant membership check
- Hono download/delete are not limited to the caller’s tenant prefix
- Hono filenames unsanitized; MIME allowlist unused
- Start tenant files require admin; membership is not consulted
- No UI
- Storage router tests mock max size as 10 MB; production default is 100 MB
