# KH-012 — Finish users, tenants, settings, and dashboard UI

- **Status:** backlog
- **Priority:** P1
- **Area:** frontend
- **Depends on:** KH-028 for the data layer

## Problem

Users list/delete and tenants list work. Invite, user detail/edit, tenant create/detail/connections, settings save/password/delete, and dashboard metrics are stubs. `/app` index redirect is not mounted. Tenants page has no prefetch loader.

## Outcome

Admin screens call the Start server functions (not Hono), with real empty/error states and no inert primary buttons. `/app` index redirect is handled in KH-024.

## References

- [docs/features/users/list-users.md](../../docs/features/users/list-users.md)
- [docs/features/tenants/list-tenants.md](../../docs/features/tenants/list-tenants.md)
- [docs/features/app/settings.md](../../docs/features/app/settings.md)
- [docs/features/app/dashboard.md](../../docs/features/app/dashboard.md)
- [KH-028](../done/KH-028-remove-hono-client.md)
