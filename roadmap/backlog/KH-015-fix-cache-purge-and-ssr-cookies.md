# KH-015 — Fix cache purge prefixes

- **Status:** backlog
- **Priority:** P1
- **Area:** cache
- **Depends on:** KH-026
- **Process:** [unify-tanstack-start.md](../unify-tanstack-start.md)

## Problem

- `purgeByType('users')` deletes `users:` but not `user:{id}`
- KV list deletes do not paginate

SSR cookie forwarding and the tenants prefetch loader were problems of the two-origin Hono client. Same-origin server functions remove that hop. Keep the cache correctness work.

## Outcome

Purge covers the keys the app writes. KV prefix deletes paginate until the listing is complete.

## References

- [docs/stack/cache.md](../../docs/stack/cache.md)
- [`apps/api/src/features/cache/infrastructure/kv-cache.ts`](../../apps/api/src/features/cache/infrastructure/kv-cache.ts)
