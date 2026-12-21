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
- `/app` should land on `/app/dashboard`. The root Start app mounts that redirect. `apps/web` still leaves the redirect unmounted.

## Authorization

- Anonymous: deny
- Signed-in: allow shell
- Admin-only destinations are not hidden in the UI. Root users, tenants, and cache calls reject non-admin sessions. Hono still serves those routes without a session

## Acceptance tests

- [x] App guard — `apps/web/tests/routes/app.test.tsx` and `tests/routes/guards.test.ts`
- [x] `/app` index redirect is mounted on the root Start app — `tests/routes/adapters.test.ts`
- [x] Root `/app/users`, `/app/tenants`, and `/app/settings` have no trailing slash
- [x] Root `/app` guard reads the same-origin session — `tests/routes/guards.test.ts` and `evidence/KH-025/`

## Code references

- [`apps/web/src/features/app/presentation/layout.tsx`](../../../apps/web/src/features/app/presentation/layout.tsx)
- [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx)
- [`src/routes/app.index.tsx`](../../../src/routes/app.index.tsx)

## Test references

- [`apps/web/tests/routes/app.test.tsx`](../../../apps/web/tests/routes/app.test.tsx)
- [`apps/web/tests/routes/app/index.test.tsx`](../../../apps/web/tests/routes/app/index.test.tsx)
- [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts)
- [`tests/routes/adapters.test.ts`](../../../tests/routes/adapters.test.ts)
