# Storage stack

## Tool

Cloudflare R2, Worker binding `STORAGE`, bucket name `khhub-storage` in [`apps/api/wrangler.json`](../../apps/api/wrangler.json).

Adapter: [`apps/api/src/features/storage/infrastructure/r2-storage.ts`](../../apps/api/src/features/storage/infrastructure/r2-storage.ts).  
HTTP: [`apps/api/src/features/storage/presentation/router.ts`](../../apps/api/src/features/storage/presentation/router.ts).

## How it is mounted

Use cases receive the Worker `Env` and construct a `StorageManager` around `env.STORAGE`. There is no repository interface. The web app exports `storageApi` but **no page calls it**.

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

Tenant upload checks size only. It does not apply `AllowedFileTypes`. Filenames are not sanitized.

## HTTP behavior

- Tenant list is prefix-scoped
- Download, info, and delete take a raw R2 key after `/storage/files/`
- Downloads set long-lived cache headers (`max-age=31536000` for files, `86400` for avatars)
- Avatar upload response URL is `/api/storage/files/{key}`, but the Worker mounts storage at `/storage/...` with no `/api` prefix

`StorageManager` also implements `copy`, `move`, `exists`, and `deleteMany`. Routes do not use those helpers. `createTenantStorage` / `createUserStorage` exist and are unused by use cases.

See [../features/storage/tenant-files.md](../features/storage/tenant-files.md) and [../features/storage/avatars.md](../features/storage/avatars.md).
