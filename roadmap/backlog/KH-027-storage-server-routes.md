# KH-027 — Move storage to authenticated server routes

- **Status:** backlog
- **Priority:** P0
- **Area:** storage, security
- **Parent:** KH-020
- **Depends on:** KH-023, KH-025
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 7

## Problem

R2 upload/download/avatars are Hono routes that accept anonymous callers and raw object keys ([`storage/presentation/router.ts`](../../apps/api/src/features/storage/presentation/router.ts)).

## Outcome

- Multipart and binary HTTP stay as Start server routes
- Session and tenant/user ownership are required
- Download/delete cannot escape the caller’s prefix
- Filenames are sanitized
- Returned avatar URLs match the Start route paths

## References

- [KH-002](./KH-002-protect-secrets-and-storage.md)
- [docs/features/storage/tenant-files.md](../../docs/features/storage/tenant-files.md)
- [docs/features/storage/avatars.md](../../docs/features/storage/avatars.md)
