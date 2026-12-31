# Storage stack

## Tool

Cloudflare R2, Worker binding `STORAGE`. The Start Worker uses local bucket `khhub-start-storage` in [`wrangler.jsonc`](../../wrangler.jsonc).

Adapter: [`src/server/storage/infrastructure/r2-storage.ts`](../../src/server/storage/infrastructure/r2-storage.ts).  
Start HTTP: [`src/routes/api/storage`](../../src/routes/api/storage).

## How it is mounted

Use cases receive the Worker `Env` and construct a `StorageManager` around `env.STORAGE`. There is no repository interface. The Start app serves upload, list, info, download, delete, and avatars as authenticated server routes. No page currently calls those routes.

## Object key layout

| Helper | Prefix |
| --- | --- |
| Tenant files | `tenants/{tenantId}/files/{filename}` |
| Tenant avatar (defined) | `tenants/{tenantId}/avatar` |
| User root | `users/{userId}` |
| User avatar | `users/{userId}/avatar` |
| User files (defined) | `users/{userId}/files/{filename}` |
| Public / temp | `public/`, `temp/` |

Tenant uploads store `${Date.now()}-${file.name}` under the tenant files prefix. Upload and list build that prefix through the tenant-scoped data layer.

## Limits

| Kind | Limit |
| --- | --- |
| Avatar | 5 MB; jpeg/png/gif/webp/svg+xml |
| Image | 10 MB |
| Document | 50 MB |
| Default / tenant upload | 100 MB |

Tenant upload checks size only. It does not apply `AllowedFileTypes`. Start uploads drop path segments, reject empty names, and replace characters outside `A-Z`, `a-z`, `0-9`, `.`, `_`, and `-`.

## HTTP behavior

- Tenant list is prefix-scoped
- Start download, info, and delete take a tenant-scoped key under `/api/storage/tenants/{tenantId}/files/` and reject `..`, a leading slash, or another prefix
- Start file and avatar responses use `Cache-Control: private`
- Mutating Start storage routes use `createCsrfMiddleware()`
- Start avatar upload response URL is `/api/storage/users/{userId}/avatar`
- Tenant file reads require membership of the named congregation, or a global admin. File mutations require the coordinator or a global admin. Avatar writes require the owner or an admin

`StorageManager` also implements `copy`, `move`, `exists`, and `deleteMany`. Routes do not use those helpers. `createTenantStorage` / `createUserStorage` exist and are unused by use cases.

See [../features/storage/tenant-files.md](../features/storage/tenant-files.md) and [../features/storage/avatars.md](../features/storage/avatars.md).
