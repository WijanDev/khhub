# Tenant files

**Status:** API implemented; no web UI; unauthenticated  
**Group:** storage

## Purpose

Upload, list, download, inspect, and delete files in R2 under a tenant prefix.

## Code

| Layer | Path |
| --- | --- |
| Router | [`apps/api/src/features/storage/presentation/router.ts`](../../../apps/api/src/features/storage/presentation/router.ts) |
| Use cases | [`upload-tenant-file.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/upload-tenant-file.use-case.ts), [`list-tenant-files.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/list-tenant-files.use-case.ts), [`get-file-info.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/get-file-info.use-case.ts), [`download-file.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/download-file.use-case.ts), [`delete-file.use-case.ts`](../../../apps/api/src/features/storage/application/use-cases/delete-file.use-case.ts) |
| Factory | [`storage-use-cases.ts`](../../../apps/api/src/features/storage/application/use-cases/storage-use-cases.ts) |
| R2 adapter | [`apps/api/src/features/storage/infrastructure/r2-storage.ts`](../../../apps/api/src/features/storage/infrastructure/r2-storage.ts) |
| Web client (unused) | [`api-client.ts`](../../../apps/web/src/shared/infrastructure/lib/api-client.ts) (`storageApi`) |
| Tests | [`apps/api/tests/features/storage/presentation/router.test.ts`](../../../apps/api/tests/features/storage/presentation/router.test.ts), [`r2-storage.test.ts`](../../../apps/api/tests/features/storage/infrastructure/r2-storage.test.ts) |

## Behavior

| Action | Route |
| --- | --- |
| Upload | `POST /storage/tenants/:tenantId/files` multipart `file` |
| List | `GET /storage/tenants/:tenantId/files?cursor&limit` |
| Info | `GET /storage/files/info/*` |
| Download | `GET /storage/files/*` |
| Delete | `DELETE /storage/files/*` |

Upload key: `tenants/{tenantId}/files/{timestamp}-{originalName}`. Max size 100 MB. List is prefix-scoped. Download/delete use the raw key.

## Gaps

- No auth or tenant membership check
- Download/delete are not limited to the caller’s tenant prefix
- Filenames unsanitized; MIME allowlist unused
- No UI
- Storage router tests mock max size as 10 MB; production default is 100 MB
