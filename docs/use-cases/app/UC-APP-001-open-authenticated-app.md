# UC-APP-001 — Open the authenticated app shell

- **Status:** partial
- **Area:** app
- **Tickets:** KH-39, KH-8
- **Feature docs:** [docs/features/app/navigation.md](../../features/app/navigation.md)

## Actor and goal

A signed-in user opens `/app` and can navigate dashboard, invitations, settings, and congregation status. A global admin also opens the admin congregation module. A global admin who belongs to a congregation sees both that module and congregation status.

## Preconditions

- Valid session

## Main flow

1. User opens an `/app` URL
2. Session is resolved through the Start server helper `getSessionFn`
3. Shell renders sidebar and page
4. User can sign out

## Failure flows

- No session → `/auth/signin`
- `/app` lands on `/app/dashboard`. The Start app mounts that redirect.
- Signed-in person opens an admin page without permission → access-denied page inside this shell. Server authorization is unchanged

## Authorization

- Anonymous: deny
- Signed-in: allow shell
- Admin destinations are hidden in the UI for non-admin users. Users, tenants, congregation admin, and cache server functions still reject non-admin sessions. Invitation create rejects publishers, banned users, and anonymous callers

## Acceptance tests

- [x] App guard — `tests/routes/guards.test.ts`
- [x] `/app` index redirect is mounted on the Start app — `tests/routes/adapters.test.ts`
- [x] `/app/users`, `/app/tenants`, and `/app/settings` have no trailing slash
- [x] `/app` guard reads the same-origin session — `tests/routes/guards.test.ts` and the evidence on [PR 37](https://github.com/WijanDev/khhub/pull/37)

## Code references

- [`src/features/app/presentation/layout.tsx`](../../../src/features/app/presentation/layout.tsx)
- [`src/routes/app.index.tsx`](../../../src/routes/app.index.tsx)

## Test references

- [`tests/routes/guards.test.ts`](../../../tests/routes/guards.test.ts)
- [`tests/routes/adapters.test.ts`](../../../tests/routes/adapters.test.ts)
