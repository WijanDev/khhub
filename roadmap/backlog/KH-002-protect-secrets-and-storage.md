# KH-002 — Protect connection strings and R2 objects

- **Status:** backlog
- **Priority:** P0
- **Area:** security, tenants, storage
- **Lands during:** KH-026, KH-027
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

Tenant connection strings are stored and returned in plaintext and cached in KV. Storage download/delete accept any R2 key. Uploads are unauthenticated. Those Hono routes will be replaced by Start server functions and server routes; the same controls must exist there.

## Outcome

- Connection strings are encrypted or omitted from list/detail results
- Storage server routes require auth and tenant/user ownership
- Download/delete cannot escape the caller’s prefix
- Filenames are sanitized

## References

- [docs/features/tenants/tenant-connections.md](../../docs/features/tenants/tenant-connections.md)
- [docs/features/storage/tenant-files.md](../../docs/features/storage/tenant-files.md)
- [KH-026](./KH-026-server-functions-users-tenants.md)
- [KH-027](./KH-027-storage-server-routes.md)
