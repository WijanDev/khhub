# Storage stack

## Tool

Cloudflare R2, Worker binding `STORAGE`. The API uses bucket `khhub-storage` in [`apps/api/wrangler.json`](../../apps/api/wrangler.json). The root Start Worker uses a separate local bucket `khhub-start-storage` in [`wrangler.jsonc`](../../wrangler.jsonc).

Adapter: [`src/server/storage/infrastructure/r2-storage.ts`](../../src/server/storage/infrastructure/r2-storage.ts).  
Hono HTTP: [`apps/api/src/features/storage/presentation/router.ts`](../../apps/api/src/features/storage/presentation/router.ts).  
Start HTTP: [`src/routes/api/storage`](../../src/routes/api/storage).

## How it is mounted

Use cases receive the Worker `Env` and construct a `StorageManager` around `env.STORAGE`. There is no repository interface. The web app exports `storageApi` but **no page calls it**. The root Start app serves the same operations as authenticated server routes and does not call `localhost:8787`.

## Object key layout

| Helper | Prefix |
| --- | --- |
| Tenant files | `tenants/{tenantId}/files/{filename}` |
| Tenant avatar (defined) | `tenants/{tenantId}/avatar` |
| User root | `users/{userId}` |
| User avatar | `users/{userId}/avatar` |
| User files (defined) | `users/{userId}/files/{filename}` |
| Public / temp | `public/`, `temp/` |

Tenant uploads store `${Date.now()}-${file.name}` under the tenant files prefix.

## Limits

| Kind | Limit |
| --- | --- |
| Avatar | 5 MB; jpeg/png/gif/webp/svg+xml |
| Image | 10 MB |
| Document | 50 MB |
| Default / tenant upload | 100 MB |

Tenant upload checks size only. It does not apply `AllowedFileTypes`. Hono filenames are not sanitized. Start uploads drop path segments, reject empty names, and replace characters outside `A-Z`, `a-z`, `0-9`, `.`, `_`, and `-`.

## HTTP behavior

- Tenant list is prefix-scoped
- Hono download, info, and delete take a raw R2 key after `/storage/files/`
- Start download, info, and delete take a tenant-scoped key under `/api/storage/tenants/{tenantId}/files/` and reject `..`, a leading slash, or another prefix
- Hono downloads set long-lived public cache headers (`max-age=31536000` for files, `86400` for avatars)
- Start file and avatar responses use `Cache-Control: private`
- Mutating Start storage routes use `createCsrfMiddleware()`
- Hono avatar upload response URL is `/api/storage/files/{key}`, but the Worker mounts storage at `/storage/...` with no `/api` prefix
- Start avatar upload response URL is `/api/storage/users/{userId}/avatar`

`StorageManager` also implements `copy`, `move`, `exists`, and `deleteMany`. Routes do not use those helpers. `createTenantStorage` / `createUserStorage` exist and are unused by use cases.

See [../features/storage/tenant-files.md](../features/storage/tenant-files.md) and [../features/storage/avatars.md](../features/storage/avatars.md).
