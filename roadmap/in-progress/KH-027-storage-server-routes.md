# KH-027 — Move storage to authenticated server routes

- **Status:** in-progress
- **Priority:** P0
- **Area:** storage, security
- **Parent:** KH-020
- **Depends on:** KH-023, KH-025
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md) phase 7
- **Plan:** [plans/KH-027.md](../plans/KH-027.md)
- **Jira:** KH-11

## Problem

R2 upload/download/avatars are Hono routes that accept anonymous callers and raw object keys ([`storage/presentation/router.ts`](../../apps/api/src/features/storage/presentation/router.ts)).

## Outcome

- Multipart and binary HTTP stay as Start server routes
- Session and tenant/user ownership are required
- Download/delete cannot escape the caller’s prefix
- Filenames are sanitized
- Returned avatar URLs match the Start route paths
- Mutating Start storage routes use `createCsrfMiddleware()`

Implementation is in progress on `feat/KH-027-storage-server-routes`. Evidence lives in [`evidence/KH-027/`](../../evidence/KH-027/). Membership stays out of this ticket.

## References

- [KH-002](./KH-002-protect-secrets-and-storage.md)
- [docs/features/storage/tenant-files.md](../../docs/features/storage/tenant-files.md)
- [docs/features/storage/avatars.md](../../docs/features/storage/avatars.md)
