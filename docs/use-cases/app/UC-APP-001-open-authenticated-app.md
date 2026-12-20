# UC-APP-001 — Open the authenticated app shell

- **Status:** partial
- **Area:** app
- **Tickets:** KH-104, KH-024
- **Feature docs:** [docs/features/app/navigation.md](../../features/app/navigation.md)

## Actor and goal

A signed-in user opens `/app` and can navigate dashboard, users, tenants, and settings.

## Preconditions

- Valid session

## Main flow

1. User opens an `/app` URL
2. Session is resolved
3. Shell renders sidebar and page
4. User can sign out

## Failure flows

- No session → `/auth/signin`
- `/app` should land on `/app/dashboard` (redirect exists but is not mounted today)

## Authorization

- Anonymous: deny
- Signed-in: allow shell
- Admin-only destinations are not hidden or enforced yet

## Acceptance tests

- [x] App guard — `apps/web/tests/routes/app.test.tsx`
- [ ] `/app` index redirect is mounted

## Code references

- [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx)

## Test references

- [`apps/web/tests/routes/app.test.tsx`](../../../apps/web/tests/routes/app.test.tsx)
- [`apps/web/tests/routes/app/index.test.tsx`](../../../apps/web/tests/routes/app/index.test.tsx)
