# Tenant files

**Status:** Start server routes require a session and congregation membership; no web UI  
**Group:** storage

## Purpose

Upload, list, download, inspect, and delete files in R2 under a tenant prefix. The Worker reaches the bucket only through the server `STORAGE` binding.

## Code

| Layer | Path |
| --- | --- |
| Start routes | [`src/routes/api/storage/tenants/$tenantId/files`](../../../src/routes/api/storage/tenants/$tenantId/files) |
| Use cases | [`upload-tenant-file.use-case.ts`](../../../src/server/storage/application/use-cases/upload-tenant-file.use-case.ts), [`list-tenant-files.use-case.ts`](../../../src/server/storage/application/use-cases/list-tenant-files.use-case.ts), [`get-file-info.use-case.ts`](../../../src/server/storage/application/use-cases/get-file-info.use-case.ts), [`download-file.use-case.ts`](../../../src/server/storage/application/use-cases/download-file.use-case.ts), [`delete-file.use-case.ts`](../../../src/server/storage/application/use-cases/delete-file.use-case.ts) |
| Factory | [`storage-use-cases.ts`](../../../src/server/storage/storage-use-cases.ts) |
| R2 adapter | [`src/server/storage/infrastructure/r2-storage.ts`](../../../src/server/storage/infrastructure/r2-storage.ts) |
| Tests | [`tests/storage/storage-server-routes.test.ts`](../../../tests/storage/storage-server-routes.test.ts), [`tests/server/storage/r2-storage.test.ts`](../../../tests/server/storage/r2-storage.test.ts) |

## Behavior

| Action | Route |
| --- | --- |
| Upload | `POST /api/storage/tenants/:tenantId/files` multipart `file` |
| List | `GET /api/storage/tenants/:tenantId/files?cursor&limit` |
| Info | `GET /api/storage/tenants/:tenantId/files/info/*` |
| Download | `GET /api/storage/tenants/:tenantId/files/*` |
| Delete | `DELETE /api/storage/tenants/:tenantId/files/*` |

Upload key: `tenants/{tenantId}/files/{timestamp}-{originalName}`, built by the tenant-scoped data layer. Max size 100 MB. List is prefix-scoped through that same layer. Download, info, and delete require a key under `tenants/{tenantId}/files/` for the tenant in the path. Uploads sanitize the filename. Downloads use `Cache-Control: private`. Mutating tenant-file routes use `createCsrfMiddleware()` and reject a cross-origin upload or delete. Reads require membership of the named congregation, or a global admin. Uploads and deletes require the coordinator of that congregation, or a global admin. A publisher member of an inactive congregation cannot use those files. The coordinator of an inactive congregation can read and mutate those files before activation. Archived congregation tenant files stay closed for every non-admin member, including the coordinator.

## Gaps

- MIME allowlist unused
- No UI
